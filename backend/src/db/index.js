/**
 * Database helpers: pool creation, schema migration and transactions.
 */
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

/** Creates a connection pool for the given PostgreSQL connection string. */
function createPool(connectionString) {
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set. See backend/.env.example');
  }
  return new Pool({ connectionString });
}

/** Applies the (idempotent) schema to the database. */
async function migrate(pool) {
  const sql = fs.readFileSync(SCHEMA_PATH, 'utf8');
  await pool.query(sql);
}

/**
 * Runs `work` inside a single transaction on a dedicated client.
 * Commits when `work` resolves, rolls back when it throws.
 */
async function withTransaction(pool, work) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { createPool, migrate, withTransaction };
