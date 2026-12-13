/**
 * Test data builders. They insert straight into the database so each test
 * only exercises the endpoint it is about.
 */
const bcrypt = require('bcryptjs');
const config = require('../../src/config');
const { createTokenService } = require('../../src/services/tokenService');

const tokens = createTokenService(config.jwt);
const DAY_MS = 24 * 60 * 60 * 1000;

/** ISO timestamp `days` from now (negative = in the past). */
const daysFromNow = (days) => new Date(Date.now() + days * DAY_MS).toISOString();

let userCounter = 0;

/** Inserts a user and returns it together with a ready-to-use auth header. */
async function createUser(pool, { role = 'user', name, email } = {}) {
  userCounter += 1;
  const n = userCounter; // captured before awaiting so parallel calls stay unique
  const passwordHash = await bcrypt.hash('password123', 4);
  const { rows } = await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, $4) RETURNING id, name, email, role`,
    [name || `User ${n}`, email || `user${n}@test.io`, passwordHash, role],
  );
  const user = rows[0];
  return { ...user, auth: `Bearer ${tokens.issue(user)}` };
}

const createAdmin = (pool) => createUser(pool, { role: 'admin' });

let eventCounter = 0;

/** Valid event payload in API (camelCase) shape; override any field. */
function eventPayload(overrides = {}) {
  eventCounter += 1;
  return {
    code: `EVT-${eventCounter}`,
    name: `Event ${eventCounter}`,
    venue: 'City Arena',
    category: 'concert',
    dateTime: daysFromNow(10),
    ticketPrice: 49.99,
    seatsAvailable: 100,
    ...overrides,
  };
}

/** Inserts an event directly and returns its id. */
async function insertEvent(pool, overrides = {}) {
  const e = eventPayload(overrides);
  const { rows } = await pool.query(
    `INSERT INTO events (code, name, venue, category, date_time, ticket_price, seats_available)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
    [e.code, e.name, e.venue, e.category, e.dateTime, e.ticketPrice, e.seatsAvailable],
  );
  return { ...e, id: rows[0].id };
}

/** Inserts a booking directly (bypassing business rules) and returns its id. */
async function insertBooking(pool, { userId, eventId, tickets = 1, totalPrice = 10, status = 'confirmed' }) {
  const { rows } = await pool.query(
    `INSERT INTO bookings (user_id, event_id, tickets, total_price, status)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [userId, eventId, tickets, totalPrice, status],
  );
  return rows[0].id;
}

/** Reads the current seats_available of an event. */
async function seatsOf(pool, eventId) {
  const { rows } = await pool.query('SELECT seats_available FROM events WHERE id = $1', [eventId]);
  return rows[0].seats_available;
}

module.exports = {
  daysFromNow,
  createUser,
  createAdmin,
  eventPayload,
  insertEvent,
  insertBooking,
  seatsOf,
};
