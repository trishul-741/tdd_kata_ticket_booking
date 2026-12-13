/**
 * Express application factory.
 *
 * Dependencies (the database pool) are injected so tests can build the app
 * against a test database and production can build it against the real one.
 */
const express = require('express');
const cors = require('cors');
const config = require('./config');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const { createUserRepository } = require('./repositories/userRepository');
const { createTokenService } = require('./services/tokenService');
const { createAuthService } = require('./services/authService');
const { createAuthRouter } = require('./routes/authRoutes');

/** Composition root: builds every repository and service once and wires them together. */
function buildServices(pool) {
  const userRepository = createUserRepository(pool);
  const tokenService = createTokenService(config.jwt);
  const authService = createAuthService({ userRepository, tokenService });
  return { tokenService, authService };
}

function createApp({ pool }) {
  if (!pool) throw new Error('createApp requires a database pool');
  const services = buildServices(pool);

  const app = express();
  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json());

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', createAuthRouter(services));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
