/**
 * Authentication / authorisation middleware.
 */
const { AuthenticationError, ForbiddenError } = require('../errors');

const BEARER_PREFIX = 'Bearer ';

/** Builds middleware that requires a valid `Authorization: Bearer <jwt>` header. */
function createAuthenticate(tokenService) {
  return function authenticate(req, res, next) {
    const header = req.headers.authorization || '';
    if (!header.startsWith(BEARER_PREFIX)) {
      return next(new AuthenticationError());
    }

    try {
      req.user = tokenService.verify(header.slice(BEARER_PREFIX.length).trim());
      return next();
    } catch (err) {
      return next(err);
    }
  };
}

/** Must run after `authenticate`: only admins may continue. */
function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    return next(new ForbiddenError('Only administrators can perform this action'));
  }
  return next();
}

module.exports = { createAuthenticate, requireAdmin };
