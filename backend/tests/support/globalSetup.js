/**
 * Jest global setup: boots a throw-away *real* PostgreSQL server for the test run.
 *
 * If TEST_DATABASE_URL is provided (e.g. in CI with a Postgres service) that
 * database is used instead and no embedded server is started.
 */
const os = require('os');
const path = require('path');
const fs = require('fs');

const TEST_PORT = 54330;

module.exports = async function globalSetup() {
  if (process.env.TEST_DATABASE_URL) {
    process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
    return;
  }

  const { default: EmbeddedPostgres } = await import('embedded-postgres');
  const databaseDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ticketing-test-pg-'));

  const server = new EmbeddedPostgres({
    databaseDir,
    user: 'postgres',
    password: 'postgres',
    port: TEST_PORT,
    persistent: false,
    // Avoid PostgreSQL 18 background I/O workers, which can outlive a fast test shutdown.
    postgresFlags: ['-c', 'io_method=sync'],
    onLog: () => {},
    onError: () => {},
  });

  await server.initialise();
  await server.start();
  await server.createDatabase('ticketing_test');

  globalThis.__EMBEDDED_PG__ = server;
  process.env.DATABASE_URL = `postgres://postgres:postgres@localhost:${TEST_PORT}/ticketing_test`;
};
