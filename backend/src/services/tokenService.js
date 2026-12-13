/**
 * Issues and verifies JSON Web Tokens.
 * The token carries only the user id (`sub`) and role; nothing sensitive.
 */
const jwt = require('jsonwebtoken');
const { AuthenticationError } = require('../errors');

function createTokenService({ secret, expiresIn }) {
  return {
    issue(user) {
      return jwt.sign({ role: user.role }, secret, { subject: String(user.id), expiresIn });
    },

    verify(token) {
      try {
        const payload = jwt.verify(token, secret);
        return { id: Number(payload.sub), role: payload.role };
      } catch (err) {
        if (err.name === 'TokenExpiredError') {
          throw new AuthenticationError('Session expired, please log in again');
        }
        throw new AuthenticationError('Invalid authentication token');
      }
    },
  };
}

module.exports = { createTokenService };
