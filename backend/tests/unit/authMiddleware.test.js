const { createAuthenticate, requireAdmin } = require('../../src/middleware/auth');
const { createTokenService } = require('../../src/services/tokenService');
const { AuthenticationError, ForbiddenError } = require('../../src/errors');

describe('authenticate middleware', () => {
  const tokens = createTokenService({ secret: 'mw-secret', expiresIn: '1h' });
  const authenticate = createAuthenticate(tokens);

  const run = (authorization) => {
    const req = { headers: authorization ? { authorization } : {} };
    const next = jest.fn();
    authenticate(req, {}, next);
    return { req, next };
  };

  it('attaches the user from a valid bearer token', () => {
    const { req, next } = run(`Bearer ${tokens.issue({ id: 3, role: 'user' })}`);
    expect(req.user).toEqual({ id: 3, role: 'user' });
    expect(next).toHaveBeenCalledWith();
  });

  it('fails with 401 when the header is missing', () => {
    const { next } = run();
    expect(next).toHaveBeenCalledWith(expect.any(AuthenticationError));
  });

  it('fails with 401 when the scheme is not Bearer', () => {
    const { next } = run('Basic abc123');
    expect(next).toHaveBeenCalledWith(expect.any(AuthenticationError));
  });

  it('fails with 401 for an invalid token', () => {
    const { next } = run('Bearer nonsense');
    expect(next).toHaveBeenCalledWith(expect.any(AuthenticationError));
  });
});

describe('requireAdmin middleware', () => {
  it('lets admins through', () => {
    const next = jest.fn();
    requireAdmin({ user: { id: 1, role: 'admin' } }, {}, next);
    expect(next).toHaveBeenCalledWith();
  });

  it('blocks regular users with 403', () => {
    const next = jest.fn();
    requireAdmin({ user: { id: 2, role: 'user' } }, {}, next);
    expect(next).toHaveBeenCalledWith(expect.any(ForbiddenError));
  });
});
