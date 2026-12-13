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
const { createAuthenticate } = require('./middleware/auth');
const { createUserRepository } = require('./repositories/userRepository');
const { createEventRepository } = require('./repositories/eventRepository');
const { createBookingRepository } = require('./repositories/bookingRepository');
const { withTransaction } = require('./db');
const { createTokenService } = require('./services/tokenService');
const { createBookingService } = require('./services/bookingService');
const { createAuthService } = require('./services/authService');
const { createEventService } = require('./services/eventService');
const { createAuthRouter } = require('./routes/authRoutes');
const { createEventRouter } = require('./routes/eventRoutes');
const { createBookingRouter } = require('./routes/bookingRoutes');

/** Composition root: builds every repository and service once and wires them together. */
function buildDependencies(pool) {
  const userRepository = createUserRepository(pool);
  const eventRepository = createEventRepository(pool);

  const bookingRepository = createBookingRepository(pool);
  const runInTransaction = (work) => withTransaction(pool, work);

  const tokenService = createTokenService(config.jwt);
  return {
    authenticate: createAuthenticate(tokenService),
    authService: createAuthService({ userRepository, tokenService }),
    eventService: createEventService({ eventRepository }),
    bookingService: createBookingService({ eventRepository, bookingRepository, runInTransaction }),
  };
}

function createApp({ pool }) {
  if (!pool) throw new Error('createApp requires a database pool');
  const deps = buildDependencies(pool);

  const app = express();
  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json());

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', createAuthRouter(deps));
  app.use('/api/events', createEventRouter(deps));
  app.use('/api/bookings', createBookingRouter(deps));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
