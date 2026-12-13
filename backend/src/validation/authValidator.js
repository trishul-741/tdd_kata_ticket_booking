/**
 * Validation for authentication payloads.
 * Each validator returns a clean, normalised object or throws a
 * ValidationError whose `details` maps field name -> message.
 */
const { ValidationError } = require('../errors');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

const asTrimmedString = (value) => (typeof value === 'string' ? value.trim() : '');

function throwIfErrors(errors) {
  if (Object.keys(errors).length > 0) {
    throw new ValidationError('Validation failed', errors);
  }
}

function validateRegistration(body = {}) {
  const input = body || {};
  const name = asTrimmedString(input.name);
  const email = asTrimmedString(input.email).toLowerCase();
  const password = typeof input.password === 'string' ? input.password : '';
  const errors = {};

  if (!name) errors.name = 'Name is required';
  else if (name.length > 100) errors.name = 'Name must be at most 100 characters';

  if (!email) errors.email = 'Email is required';
  else if (!EMAIL_PATTERN.test(email)) errors.email = 'Email is not valid';

  if (!password) errors.password = 'Password is required';
  else if (password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
  }

  throwIfErrors(errors);
  return { name, email, password };
}

function validateLogin(body = {}) {
  const input = body || {};
  const email = asTrimmedString(input.email).toLowerCase();
  const password = typeof input.password === 'string' ? input.password : '';
  const errors = {};

  if (!email) errors.email = 'Email is required';
  if (!password) errors.password = 'Password is required';

  throwIfErrors(errors);
  return { email, password };
}

module.exports = { validateRegistration, validateLogin };
