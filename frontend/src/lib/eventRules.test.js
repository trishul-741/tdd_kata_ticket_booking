import { bookingAvailability, hasStarted, formatPrice, toQueryString, ticketLimit } from './eventRules';

const NOW = new Date('2027-01-10T12:00:00Z');
const event = (overrides = {}) => ({
  id: 1,
  dateTime: '2027-01-20T18:00:00Z',
  seatsAvailable: 10,
  ticketPrice: 500,
  ...overrides,
});

describe('hasStarted', () => {
  it('is false for a future event', () => {
    expect(hasStarted(event(), NOW)).toBe(false);
  });

  it('is true once the start time is reached', () => {
    expect(hasStarted(event({ dateTime: '2027-01-10T12:00:00Z' }), NOW)).toBe(true);
  });
});

describe('bookingAvailability', () => {
  it('allows booking a future event with seats', () => {
    expect(bookingAvailability(event(), NOW)).toEqual({ canBook: true, reason: null });
  });

  it('blocks a sold-out event', () => {
    expect(bookingAvailability(event({ seatsAvailable: 0 }), NOW)).toEqual({
      canBook: false,
      reason: 'Sold out',
    });
  });

  it('blocks an event that has started, even with seats left', () => {
    expect(bookingAvailability(event({ dateTime: '2027-01-01T10:00:00Z' }), NOW)).toEqual({
      canBook: false,
      reason: 'Already started',
    });
  });
});

describe('ticketLimit', () => {
  it('caps the selectable tickets at 10 per booking', () => {
    expect(ticketLimit(event({ seatsAvailable: 250 }))).toBe(10);
  });

  it('never offers more than the seats available', () => {
    expect(ticketLimit(event({ seatsAvailable: 3 }))).toBe(3);
  });
});

describe('formatPrice', () => {
  it('formats rupees without unnecessary decimals', () => {
    expect(formatPrice(1499)).toBe('₹1,499');
  });

  it('keeps paise when present', () => {
    expect(formatPrice(49.5)).toBe('₹49.50');
  });

  it('labels zero as free', () => {
    expect(formatPrice(0)).toBe('Free');
  });
});

describe('toQueryString', () => {
  it('drops empty values and encodes the rest', () => {
    expect(toQueryString({ name: 'rock & roll', venue: '', category: 'concert', minPrice: undefined })).toBe(
      '?name=rock+%26+roll&category=concert',
    );
  });

  it('returns an empty string when nothing is set', () => {
    expect(toQueryString({ name: '  ' })).toBe('');
  });
});
