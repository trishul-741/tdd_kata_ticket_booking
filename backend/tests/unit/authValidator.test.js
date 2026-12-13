const { validateRegistration, validateLogin } = require('../../src/validation/authValidator');
const { ValidationError } = require('../../src/errors');

describe('validateRegistration', () => {
  const valid = { name: 'Asha Rao', email: 'Asha@Example.com ', password: 'secret123' };

  it('returns normalised input when valid', () => {
    expect(validateRegistration(valid)).toEqual({
      name: 'Asha Rao',
      email: 'asha@example.com',
      password: 'secret123',
    });
  });

  it.each([
    ['name is missing', { ...valid, name: undefined }, 'name'],
    ['name is blank', { ...valid, name: '   ' }, 'name'],
    ['email is missing', { ...valid, email: undefined }, 'email'],
    ['email is malformed', { ...valid, email: 'not-an-email' }, 'email'],
    ['password is missing', { ...valid, password: undefined }, 'password'],
    ['password is shorter than 8 characters', { ...valid, password: 'short' }, 'password'],
  ])('rejects input when %s', (_label, input, field) => {
    expect(() => validateRegistration(input)).toThrow(ValidationError);
    try {
      validateRegistration(input);
    } catch (err) {
      expect(err.details).toHaveProperty(field);
    }
  });

  it('rejects a missing body', () => {
    expect(() => validateRegistration(undefined)).toThrow(ValidationError);
  });
});

describe('validateLogin', () => {
  it('returns normalised credentials', () => {
    expect(validateLogin({ email: ' USER@x.io', password: 'whatever1' })).toEqual({
      email: 'user@x.io',
      password: 'whatever1',
    });
  });

  it('requires email and password', () => {
    expect(() => validateLogin({ email: 'a@b.co' })).toThrow(ValidationError);
    expect(() => validateLogin({ password: 'x' })).toThrow(ValidationError);
  });
});
