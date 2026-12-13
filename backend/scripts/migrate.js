/** Applies the database schema to DATABASE_URL. */
const config = require('../src/config');
const { createPool, migrate } = require('../src/db');

(async () => {
  const pool = createPool(config.databaseUrl);
  try {
    await migrate(pool);
    console.log('Schema applied.');
  } finally {
    await pool.end();
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
