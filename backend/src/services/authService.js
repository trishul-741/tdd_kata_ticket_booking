/**
 * Registration and login use cases.
 */
const bcrypt = require('bcryptjs');
const { ConflictError, AuthenticationError } = require('../errors');
const { validateRegistration, validateLogin } = require('../validation/authValidator');
const { PG_UNIQUE_VIOLATION } = require('../db/errorCodes');

const BCRYPT_ROUNDS = 10;

/** Public view of a user: never includes the password hash. */
const toPublicUser = ({ id, name, email, role }) => ({ id, name, email, role });

function createAuthService({ userRepository, tokenService }) {
  const authResult = (user) => ({ token: tokenService.issue(user), user: toPublicUser(user) });

  return {
    async register(body) {
      const { name, email, password } = validateRegistration(body);

      // Role is never taken from the request: everyone registers as a regular user.
      const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
      try {
        const user = await userRepository.create({ name, email, passwordHash });
        return authResult(user);
      } catch (err) {
        if (err.code === PG_UNIQUE_VIOLATION) {
          throw new ConflictError('This email is already registered');
        }
        throw err;
      }
    },

    async login(body) {
      const { email, password } = validateLogin(body);
      const user = await userRepository.findByEmail(email);

      // Same message for unknown email and wrong password, so accounts can't be enumerated.
      const passwordMatches = user && (await bcrypt.compare(password, user.passwordHash));
      if (!passwordMatches) {
        throw new AuthenticationError('Invalid email or password');
      }
      return authResult(user);
    },
  };
}

module.exports = { createAuthService, toPublicUser };
