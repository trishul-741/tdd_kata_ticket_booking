/**
 * Event management use cases (catalogue + admin operations).
 */
const { ConflictError, NotFoundError } = require('../errors');
const {
  validateEventCreate,
  validateEventUpdate,
  validateSearchQuery,
  parseId,
} = require('../validation/eventValidator');
const { validateSeatCount } = require('../validation/bookingValidator');

const UNIQUE_VIOLATION = '23505';

function createEventService({ eventRepository }) {
  /** Turns the database's unique-code violation into a clear domain error. */
  async function guardUniqueCode(code, operation) {
    try {
      return await operation();
    } catch (err) {
      if (err.code === UNIQUE_VIOLATION) {
        throw new ConflictError(`An event with code ${code} already exists`);
      }
      throw err;
    }
  }

  return {
    async createEvent(body) {
      const event = validateEventCreate(body);
      return guardUniqueCode(event.code, () => eventRepository.create(event));
    },

    listUpcomingEvents() {
      return eventRepository.findUpcoming();
    },

    searchEvents(query) {
      return eventRepository.search(validateSearchQuery(query));
    },

    async updateEvent(rawId, body) {
      const id = parseId(rawId, 'Event id');
      const changes = validateEventUpdate(body);
      const updated = await guardUniqueCode(changes.code, () => eventRepository.update(id, changes));
      if (!updated) throw new NotFoundError('Event not found');
      return updated;
    },

    async addSeats(rawId, body) {
      const id = parseId(rawId, 'Event id');
      const seats = validateSeatCount(body);
      const updated = await eventRepository.changeSeats(id, seats);
      if (!updated) throw new NotFoundError('Event not found');
      return updated;
    },

    async deleteEvent(rawId) {
      const id = parseId(rawId, 'Event id');
      const deleted = await eventRepository.delete(id);
      if (!deleted) throw new NotFoundError('Event not found');
    },
  };
}

module.exports = { createEventService };
