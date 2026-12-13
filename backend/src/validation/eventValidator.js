/**
 * Validation and normalisation of event payloads.
 *
 * Each field has one rule: a function that takes the raw value and returns
 * either { value } (normalised) or { error }. Create checks every field;
 * update checks only the fields it receives.
 */
const { ValidationError } = require('../errors');

const CATEGORIES = Object.freeze(['concert', 'conference', 'sports', 'theatre']);
const CODE_PATTERN = /^[A-Z0-9][A-Z0-9_-]{1,49}$/;

const isBlank = (v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '');

/** Parses numbers that may arrive as JSON numbers or numeric strings. */
function toNumber(value) {
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && value.trim() !== '') return Number(value);
  return NaN;
}

function requiredText(label, maxLength) {
  return (raw) => {
    if (isBlank(raw) || typeof raw !== 'string') return { error: `${label} is required` };
    const value = raw.trim();
    if (value.length > maxLength) return { error: `${label} must be at most ${maxLength} characters` };
    return { value };
  };
}

const FIELD_RULES = {
  code(raw) {
    if (isBlank(raw) || typeof raw !== 'string') return { error: 'Event code is required' };
    const value = raw.trim().toUpperCase();
    if (!CODE_PATTERN.test(value)) {
      return { error: 'Event code must be 2-50 letters, digits, "-" or "_"' };
    }
    return { value };
  },
  name: requiredText('Name', 200),
  venue: requiredText('Venue', 200),
  category(raw) {
    const value = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
    if (!CATEGORIES.includes(value)) {
      return { error: `Category must be one of: ${CATEGORIES.join(', ')}` };
    }
    return { value };
  },
  dateTime(raw) {
    if (isBlank(raw)) return { error: 'Date and time is required' };
    const value = new Date(raw);
    if (Number.isNaN(value.getTime())) return { error: 'Date and time is not valid' };
    return { value };
  },
  ticketPrice(raw) {
    const value = toNumber(raw);
    if (!Number.isFinite(value) || value < 0) {
      return { error: 'Ticket price must be a number of at least 0' };
    }
    if (Math.round(value * 100) !== value * 100) {
      return { error: 'Ticket price can have at most 2 decimal places' };
    }
    return { value };
  },
  seatsAvailable(raw) {
    const value = toNumber(raw);
    if (!Number.isInteger(value) || value < 0) {
      return { error: 'Seats available must be a whole number of at least 0' };
    }
    return { value };
  },
};

const EVENT_FIELDS = Object.keys(FIELD_RULES);

/** Applies the rules for `fields` to `input`, collecting all errors before throwing. */
function applyRules(input, fields) {
  const result = {};
  const errors = {};
  for (const field of fields) {
    const { value, error } = FIELD_RULES[field](input[field]);
    if (error) errors[field] = error;
    else result[field] = value;
  }
  if (Object.keys(errors).length > 0) {
    throw new ValidationError('Validation failed', errors);
  }
  return result;
}

function validateEventCreate(body) {
  return applyRules(body || {}, EVENT_FIELDS);
}

function validateEventUpdate(body) {
  const input = body || {};
  const provided = EVENT_FIELDS.filter((field) => input[field] !== undefined);
  if (provided.length === 0) {
    throw new ValidationError(`Provide at least one field to update: ${EVENT_FIELDS.join(', ')}`);
  }
  return applyRules(input, provided);
}

/**
 * Validates GET /api/events/search query parameters.
 * Blank parameters are ignored; returns only the filters that were given.
 */
function validateSearchQuery(query = {}) {
  const filters = {};
  const errors = {};
  const present = (key) => !isBlank(query[key]);

  for (const key of ['name', 'venue']) {
    if (present(key)) filters[key] = String(query[key]).trim();
  }

  if (present('category')) {
    const { value, error } = FIELD_RULES.category(query.category);
    if (error) errors.category = error;
    else filters.category = value;
  }

  for (const key of ['from', 'to']) {
    if (present(key)) {
      const date = new Date(query[key]);
      if (Number.isNaN(date.getTime())) errors[key] = `"${key}" must be a valid date`;
      else filters[key] = date;
    }
  }

  for (const key of ['minPrice', 'maxPrice']) {
    if (present(key)) {
      const price = toNumber(query[key]);
      if (!Number.isFinite(price) || price < 0) errors[key] = `"${key}" must be a number of at least 0`;
      else filters[key] = price;
    }
  }

  if (filters.from && filters.to && filters.from > filters.to) {
    errors.to = '"to" must be on or after "from"';
  }
  if (filters.minPrice !== undefined && filters.maxPrice !== undefined && filters.minPrice > filters.maxPrice) {
    errors.maxPrice = '"maxPrice" must be greater than or equal to "minPrice"';
  }

  if (Object.keys(errors).length > 0) {
    throw new ValidationError('Invalid search filters', errors);
  }
  return filters;
}

/** Parses a route id parameter, which must be a positive integer. */
function parseId(raw, label = 'id') {
  const id = Number(raw);
  if (!/^\d+$/.test(String(raw)) || !Number.isSafeInteger(id) || id < 1) {
    throw new ValidationError(`${label} must be a positive whole number`);
  }
  return id;
}

module.exports = {
  CATEGORIES,
  toNumber,
  validateEventCreate,
  validateEventUpdate,
  validateSearchQuery,
  parseId,
};
