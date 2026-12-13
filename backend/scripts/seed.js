/**
 * Seeds the database with an admin account (from ADMIN_EMAIL / ADMIN_PASSWORD)
 * and a handful of upcoming sample events. Safe to run repeatedly.
 */
const bcrypt = require('bcryptjs');
const config = require('../src/config');
const { createPool, migrate } = require('../src/db');

const DAY_MS = 24 * 60 * 60 * 1000;

/** Date `days` from now at the given local hour. */
function inDays(days, hour) {
  const date = new Date(Date.now() + days * DAY_MS);
  date.setHours(hour, 0, 0, 0);
  return date;
}

const SAMPLE_EVENTS = [
  ['NEON-NIGHTS', 'Neon Nights Live', 'Riverside Arena, Mumbai', 'concert', inDays(6, 19), 1499, 250],
  ['DEVSUMMIT-27', 'DevSummit 2027', 'Bangalore International Centre', 'conference', inDays(14, 9), 2999, 400],
  ['DERBY-FINAL', 'City Derby Final', 'Jawaharlal Nehru Stadium, Delhi', 'sports', inDays(9, 18), 899, 1200],
  ['HAMLET-REIMAGINED', 'Hamlet Reimagined', 'Prithvi Theatre, Mumbai', 'theatre', inDays(4, 20), 650, 80],
  ['JAZZ-MONSOON', 'Monsoon Jazz Evening', 'Blue Frog, Pune', 'concert', inDays(21, 20), 1200, 120],
  ['AI-FORUM', 'Applied AI Forum', 'HICC, Hyderabad', 'conference', inDays(30, 10), 4500, 300],
  ['T20-SHOWDOWN', 'T20 Showdown', 'Eden Gardens, Kolkata', 'sports', inDays(18, 19), 1500, 2],
  ['COMEDY-IMPROV', 'Improv Comedy Night', 'Canvas Laugh Club, Noida', 'theatre', inDays(2, 21), 499, 0],
];

async function seed() {
  const pool = createPool(config.databaseUrl);
  try {
    await migrate(pool);

    const email = (process.env.ADMIN_EMAIL || 'admin@example.com').toLowerCase();
    const password = process.env.ADMIN_PASSWORD || 'Admin@12345';
    const hash = await bcrypt.hash(password, 10);
    await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ('Administrator', $1, $2, 'admin')
       ON CONFLICT (email) DO UPDATE SET role = 'admin', password_hash = EXCLUDED.password_hash`,
      [email, hash],
    );
    console.log(`Admin ready: ${email}`);

    for (const [code, name, venue, category, dateTime, price, seats] of SAMPLE_EVENTS) {
      await pool.query(
        `INSERT INTO events (code, name, venue, category, date_time, ticket_price, seats_available)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (code) DO NOTHING`,
        [code, name, venue, category, dateTime, price, seats],
      );
    }
    console.log(`Sample events ready (${SAMPLE_EVENTS.length}).`);
  } finally {
    await pool.end();
  }
}

seed().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
