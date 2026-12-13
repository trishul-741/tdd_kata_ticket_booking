/**
 * Centralised runtime configuration.
 * Every value comes from the environment so the same build can run locally,
 * in tests and in production without code changes.
 */
require('dotenv').config({ quiet: true });

const config = {
  port: Number(process.env.PORT) || 4000,
  corsOrigin: process.env.CORS_ORIGIN || '*',
  databaseUrl: process.env.DATABASE_URL,
  jwt: {
    secret: process.env.JWT_SECRET || 'dev-only-secret-change-me',
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  },
};

module.exports = config;
