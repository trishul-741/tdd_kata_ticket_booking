/**
 * Ticket booking use cases.
 *
 * Every flow runs in one database transaction and locks the event row first,
 * so the seat check and the seat update cannot interleave with another request.
 */
const { ValidationError, NotFoundError } = require('../errors');
const { parseId } = require('../validation/eventValidator');
const { validateTicketCount } = require('../validation/bookingValidator');

/** True once the event's start time has been reached. */
const hasStarted = (event, now = new Date()) => new Date(event.dateTime) <= now;

/** Price in cents avoids floating point drift when multiplying money. */
const totalPriceFor = (ticketPrice, tickets) => Math.round(ticketPrice * 100) * tickets / 100;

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
        return { ...booking, event: updatedEvent };
      });
    },
  };
}

module.exports = { createBookingService, hasStarted, totalPriceFor };
