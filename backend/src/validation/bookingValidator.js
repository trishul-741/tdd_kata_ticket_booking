/**
 * Validation for booking-related payloads.
 */
const { ValidationError } = require('../errors');
const { toNumber } = require('./eventValidator');

/** Returns `value` as a whole number >= 1, or throws with `message`. */
function positiveWholeNumber(value, message) {
  const number = toNumber(value);
  if (!Number.isInteger(number) || number < 1) {
    throw new ValidationError(message);
  }
  return number;
}

/** Body of POST /api/events/:id/book -> number of tickets. */
function validateTicketCount(body) {
  return positiveWholeNumber(body?.tickets, 'Number of tickets must be a whole number of at least 1');
}

/** Body of POST /api/events/:id/add-seats -> number of seats to add. */
function validateSeatCount(body) {
  return positiveWholeNumber(body?.seats, 'Number of seats must be a whole number of at least 1');
}

module.exports = { validateTicketCount, validateSeatCount };
