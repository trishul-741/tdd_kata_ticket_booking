const jwt = require('jsonwebtoken');
const { createTokenService } = require('../../src/services/tokenService');
const { AuthenticationError } = require('../../src/errors');

describe('tokenService', () => {
  const tokens = createTokenService({ secret: 'unit-test-secret', expiresIn: '1h' });

  it('issues a token that round-trips the user id and role', () => {
    const token = tokens.issue({ id: 7, role: 'admin' });
    expect(tokens.verify(token)).toEqual({ id: 7, role: 'admin' });
  });

  it('rejects tokens signed with another secret', () => {
    const foreign = jwt.sign({ sub: '7', role: 'admin' }, 'other-secret');
    expect(() => tokens.verify(foreign)).toThrow(AuthenticationError);
  });

  it('rejects expired tokens', () => {
    const expired = jwt.sign({ sub: '7', role: 'user' }, 'unit-test-secret', { expiresIn: -10 });
    expect(() => tokens.verify(expired)).toThrow(/expired/i);
  });

  it('rejects garbage', () => {
    expect(() => tokens.verify('not.a.jwt')).toThrow(AuthenticationError);
  });
});
