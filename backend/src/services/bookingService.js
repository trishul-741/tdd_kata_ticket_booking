/**
 * Ticket booking use cases.
 *
 * Every flow that changes seats runs in one database transaction and locks
 * the rows it reads first, so checks and updates cannot interleave with
 * another request.
 */
const {
  ValidationError,
  NotFoundError,
  ForbiddenError,
  ConflictError,
} = require('../errors');
const { parseId } = require('../validation/eventValidator');
const { validateTicketCount } = require('../validation/bookingValidator');

/** True once the event's start time has been reached. */
const hasStarted = (event, now = new Date()) => new Date(event.dateTime) <= now;

/** Price in cents avoids floating point drift when multiplying money. */
const totalPriceFor = (ticketPrice, tickets) => (Math.round(ticketPrice * 100) * tickets) / 100;

/** A booking can be cancelled while it is confirmed and its event has not started. */
const isCancellable = (booking) => booking.status === 'confirmed' && !hasStarted(booking.event);

const withCancelFlag = (booking) => ({ ...booking, canCancel: isCancellable(booking) });

function createBookingService({ eventRepository, bookingRepository, runInTransaction }) {
  return {
    async bookTickets(userId, rawEventId, body) {
      const eventId = parseId(rawEventId, 'Event id');
      const tickets = validateTicketCount(body);

      return runInTransaction(async (tx) => {
        const event = await eventRepository.findByIdForUpdate(eventId, tx);
        if (!event) throw new NotFoundError('Event not found');

        if (hasStarted(event)) {
          throw new ValidationError('This event has already started and can no longer be booked');
        }
        if (event.seatsAvailable === 0) {
          throw new ValidationError('This event is sold out');
        }
        if (tickets > event.seatsAvailable) {
          throw new ValidationError(`Only ${event.seatsAvailable} seats are available for this event`);
        }

        const updatedEvent = await eventRepository.changeSeats(eventId, -tickets, tx);
        const booking = await bookingRepository.create(
          { userId, eventId, tickets, totalPrice: totalPriceFor(event.ticketPrice, tickets) },
          tx,
        );
        return withCancelFlag({ ...booking, event: updatedEvent });
      });
    },

    async listMyBookings(userId) {
      const bookings = await bookingRepository.findByUser(userId);
      return bookings.map(withCancelFlag);
    },

    async cancelBooking(userId, rawBookingId) {
      const bookingId = parseId(rawBookingId, 'Booking id');

      return runInTransaction(async (tx) => {
        const booking = await bookingRepository.findByIdForUpdate(bookingId, tx);
        if (!booking) throw new NotFoundError('Booking not found');

        if (booking.userId !== userId) {
          throw new ForbiddenError('You can only cancel your own bookings');
        }
        if (booking.status === 'cancelled') {
          throw new ConflictError('This booking has already been cancelled');
        }
        if (hasStarted(booking.event)) {
          throw new ValidationError('Bookings cannot be cancelled after the event has started');
        }

        const cancelled = await bookingRepository.markCancelled(bookingId, tx);
        await eventRepository.changeSeats(booking.eventId, booking.tickets, tx);
        return withCancelFlag({ ...cancelled, event: booking.event });
      });
    },
  };
}

module.exports = { createBookingService, hasStarted, totalPriceFor, isCancellable };
