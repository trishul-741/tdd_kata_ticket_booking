const {
  validateEventCreate,
  validateEventUpdate,
  parseId,
} = require('../../src/validation/eventValidator');
const { ValidationError } = require('../../src/errors');

const valid = {
  code: ' rock-24 ',
  name: ' Rock Night ',
  venue: 'Stadium',
  category: 'Concert',
  dateTime: '2030-05-01T18:30:00.000Z',
  ticketPrice: 25.5,
  seatsAvailable: 200,
};

const detailsOf = (fn) => {
  try {
    fn();
  } catch (err) {
    expect(err).toBeInstanceOf(ValidationError);
    return err.details;
  }
  throw new Error('expected a ValidationError');
};

describe('validateEventCreate', () => {
  it('normalises a valid payload', () => {
    expect(validateEventCreate(valid)).toEqual({
      code: 'ROCK-24',
      name: 'Rock Night',
      venue: 'Stadium',
      category: 'concert',
      dateTime: new Date('2030-05-01T18:30:00.000Z'),
      ticketPrice: 25.5,
      seatsAvailable: 200,
    });
  });

  it('accepts numeric strings for price and seats', () => {
    const result = validateEventCreate({ ...valid, ticketPrice: '10', seatsAvailable: '5' });
    expect(result.ticketPrice).toBe(10);
    expect(result.seatsAvailable).toBe(5);
  });

  it('reports every missing field at once', () => {
    expect(Object.keys(detailsOf(() => validateEventCreate({})))).toEqual(
      expect.arrayContaining([
        'code',
        'name',
        'venue',
        'category',
        'dateTime',
        'ticketPrice',
        'seatsAvailable',
      ]),
    );
  });

  it.each([
    ['category', { category: 'circus' }],
    ['code', { code: 'has spaces!' }],
    ['dateTime', { dateTime: 'tomorrow-ish' }],
    ['ticketPrice', { ticketPrice: -1 }],
    ['ticketPrice', { ticketPrice: 1.234 }],
    ['ticketPrice', { ticketPrice: 'free' }],
    ['seatsAvailable', { seatsAvailable: -5 }],
    ['seatsAvailable', { seatsAvailable: 2.5 }],
  ])('rejects an invalid %s', (field, override) => {
    expect(detailsOf(() => validateEventCreate({ ...valid, ...override }))).toHaveProperty(field);
  });
});

describe('validateEventUpdate', () => {
  it('validates only the fields provided', () => {
    expect(validateEventUpdate({ name: 'New name', ticketPrice: 30 })).toEqual({
      name: 'New name',
      ticketPrice: 30,
    });
  });

  it('rejects an empty update', () => {
    expect(() => validateEventUpdate({})).toThrow(/at least one/i);
  });

  it('rejects invalid provided fields', () => {
    expect(detailsOf(() => validateEventUpdate({ category: 'opera' }))).toHaveProperty('category');
  });

  it('ignores unknown fields such as id', () => {
    expect(validateEventUpdate({ id: 99, venue: 'Hall B' })).toEqual({ venue: 'Hall B' });
  });
});

describe('parseId', () => {
  it('parses positive integer ids', () => {
    expect(parseId('42')).toBe(42);
  });

  it.each(['abc', '0', '-3', '1.5', ''])('rejects %p', (raw) => {
    expect(() => parseId(raw)).toThrow(ValidationError);
  });
});
