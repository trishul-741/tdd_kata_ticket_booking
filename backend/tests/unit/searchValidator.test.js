const { validateSearchQuery } = require('../../src/validation/eventValidator');
const { ValidationError } = require('../../src/errors');

describe('validateSearchQuery', () => {
  it('returns an empty filter for an empty query', () => {
    expect(validateSearchQuery({})).toEqual({});
  });

  it('normalises every supported filter', () => {
    expect(
      validateSearchQuery({
        name: ' rock ',
        venue: 'arena',
        category: 'Sports',
        from: '2030-01-01',
        to: '2030-02-01',
        minPrice: '10',
        maxPrice: '99.5',
      }),
    ).toEqual({
      name: 'rock',
      venue: 'arena',
      category: 'sports',
      from: new Date('2030-01-01'),
      to: new Date('2030-02-01'),
      minPrice: 10,
      maxPrice: 99.5,
    });
  });

  it('drops blank filters', () => {
    expect(validateSearchQuery({ name: '  ', category: '' })).toEqual({});
  });

  it.each([
    ['category', { category: 'circus' }],
    ['from', { from: 'someday' }],
    ['to', { to: 'never' }],
    ['minPrice', { minPrice: 'cheap' }],
    ['maxPrice', { maxPrice: '-4' }],
  ])('rejects an invalid %s', (field, query) => {
    try {
      validateSearchQuery(query);
      throw new Error('expected a ValidationError');
    } catch (err) {
      expect(err).toBeInstanceOf(ValidationError);
      expect(err.details).toHaveProperty(field);
    }
  });

  it('rejects inverted ranges', () => {
    expect(() => validateSearchQuery({ from: '2030-02-01', to: '2030-01-01' })).toThrow(ValidationError);
    expect(() => validateSearchQuery({ minPrice: '50', maxPrice: '10' })).toThrow(ValidationError);
  });
});
