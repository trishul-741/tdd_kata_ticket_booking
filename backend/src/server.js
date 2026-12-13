/** Entry point: connects to PostgreSQL, applies the schema and starts the HTTP server. */
const config = require('./config');
const { createPool, migrate } = require('./db');
const { createApp } = require('./app');

async function start() {
  const pool = createPool(config.databaseUrl);
  await migrate(pool);

  const app = createApp({ pool });
  app.listen(config.port, () => {
    console.log(`Ticket booking API listening on http://localhost:${config.port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
