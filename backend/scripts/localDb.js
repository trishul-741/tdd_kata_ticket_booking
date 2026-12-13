/**
 * Starts a local, persistent PostgreSQL server for development using the
 * `embedded-postgres` package (real PostgreSQL binaries, no install needed).
 *
 * Data lives in backend/.pgdata. Press Ctrl+C to stop the server.
 * If you already run PostgreSQL yourself, skip this and point DATABASE_URL at it.
 */
const fs = require('fs');
const path = require('path');

const PORT = 5433;
const DATABASE = 'ticketing';
const dataDir = path.join(__dirname, '..', '.pgdata');

async function main() {
  const { default: EmbeddedPostgres } = await import('embedded-postgres');
  const firstRun = !fs.existsSync(dataDir);

  const server = new EmbeddedPostgres({
    databaseDir: dataDir,
    user: 'postgres',
    password: 'postgres',
    port: PORT,
    persistent: true,
    postgresFlags: ['-c', 'io_method=sync'],
    onLog: () => {},
  });

  if (firstRun) await server.initialise();
  await server.start();
  if (firstRun) await server.createDatabase(DATABASE);

  console.log(`PostgreSQL running: postgres://postgres:postgres@localhost:${PORT}/${DATABASE}`);
  console.log('Press Ctrl+C to stop.');

  const shutdown = async () => {
    await server.stop();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('Could not start local PostgreSQL:', err);
  process.exit(1);
});
