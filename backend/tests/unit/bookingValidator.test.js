const { validateTicketCount, validateSeatCount } = require('../../src/validation/bookingValidator');
const { ValidationError } = require('../../src/errors');

describe('validateTicketCount', () => {
  it.each([
    [{ tickets: 1 }, 1],
    [{ tickets: 4 }, 4],
    [{ tickets: '3' }, 3],
  ])('accepts %p', (body, expected) => {
    expect(validateTicketCount(body)).toBe(expected);
  });

  it.each([
    ['missing', {}],
    ['zero', { tickets: 0 }],
    ['negative', { tickets: -2 }],
    ['fractional', { tickets: 1.5 }],
    ['non-numeric', { tickets: 'two' }],
    ['null', { tickets: null }],
  ])('rejects %s tickets', (_label, body) => {
    expect(() => validateTicketCount(body)).toThrow(ValidationError);
    expect(() => validateTicketCount(body)).toThrow(/whole number of at least 1/);
  });

  it('rejects a missing body', () => {
    expect(() => validateTicketCount(undefined)).toThrow(ValidationError);
  });
});

describe('validateSeatCount', () => {
  it('accepts a positive whole number', () => {
    expect(validateSeatCount({ seats: 50 })).toBe(50);
  });

  it.each([{}, { seats: 0 }, { seats: -1 }, { seats: 2.5 }])('rejects %p', (body) => {
    expect(() => validateSeatCount(body)).toThrow(/whole number of at least 1/);
  });
});
