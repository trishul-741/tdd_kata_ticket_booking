/**
 * Event management use cases (catalogue + admin operations).
 */
const { ConflictError, NotFoundError } = require('../errors');
const { PG_UNIQUE_VIOLATION } = require('../db/errorCodes');
const { parseId } = require('../validation/helpers');
const {
  validateEventCreate,
  validateEventUpdate,
  validateSearchQuery,
} = require('../validation/eventValidator');
const { validateSeatCount } = require('../validation/bookingValidator');

/** Returns `result`, or throws 404 when the repository found nothing. */
function orEventNotFound(result) {
  if (!result) throw new NotFoundError('Event not found');
  return result;
}

/** Runs `operation`, turning a unique-code violation into a clear 409. */
async function guardUniqueCode(code, operation) {
  try {
    return await operation();
  } catch (err) {
    if (err.code === PG_UNIQUE_VIOLATION) {
      throw new ConflictError(`An event with code ${code} already exists`);
    }
    throw err;
  }
}

function createEventService({ eventRepository }) {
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
      return orEventNotFound(
        await guardUniqueCode(changes.code, () => eventRepository.update(id, changes)),
      );
    },

    async addSeats(rawId, body) {
      const id = parseId(rawId, 'Event id');
      const seats = validateSeatCount(body);
      return orEventNotFound(await eventRepository.changeSeats(id, seats));
    },

    async deleteEvent(rawId) {
      const id = parseId(rawId, 'Event id');
      orEventNotFound(await eventRepository.delete(id));
    },
  };
}

module.exports = { createEventService };
