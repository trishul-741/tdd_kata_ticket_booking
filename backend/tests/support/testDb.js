/**
 * Shared helpers for integration tests: one pool per test file,
 * schema applied once, and every table emptied between tests.
 */
const { createPool, migrate } = require('../../src/db');

function setupTestDb() {
  const ctx = { pool: null };

  beforeAll(async () => {
    ctx.pool = createPool(process.env.DATABASE_URL);
    await migrate(ctx.pool);
  });

  beforeEach(async () => {
    await ctx.pool.query('TRUNCATE bookings, events, users RESTART IDENTITY CASCADE');
  });

  afterAll(async () => {
    await ctx.pool.end();
  });

  return ctx;
}

module.exports = { setupTestDb };
