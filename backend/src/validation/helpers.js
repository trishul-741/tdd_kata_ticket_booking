/**
 * Small building blocks shared by all validators.
 */
const { ValidationError } = require('../errors');

/** True for undefined, null and whitespace-only strings. */
const isBlank = (value) =>
  value === undefined || value === null || (typeof value === 'string' && value.trim() === '');

/** Trims strings; anything else becomes an empty string. */
const asTrimmedString = (value) => (typeof value === 'string' ? value.trim() : '');

/** Parses numbers that may arrive as JSON numbers or numeric strings; NaN otherwise. */
function toNumber(value) {
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && value.trim() !== '') return Number(value);
  return NaN;
}

/** Throws one ValidationError carrying every collected field error. */
function throwIfErrors(errors, message = 'Validation failed') {
  if (Object.keys(errors).length > 0) {
    throw new ValidationError(message, errors);
  }
}

/** Parses a route id parameter, which must be a positive whole number. */
function parseId(raw, label = 'id') {
  const id = Number(raw);
  if (!/^\d+$/.test(String(raw)) || !Number.isSafeInteger(id) || id < 1) {
    throw new ValidationError(`${label} must be a positive whole number`);
  }
  return id;
}

module.exports = { isBlank, asTrimmedString, toNumber, throwIfErrors, parseId };
