-- Schema for the Event Ticket Booking System.
-- Idempotent: safe to run on every start-up.

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT         NOT NULL,
  role          VARCHAR(10)  NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS events (
  id              SERIAL PRIMARY KEY,
  code            VARCHAR(50)   NOT NULL UNIQUE,
  name            VARCHAR(200)  NOT NULL,
  venue           VARCHAR(200)  NOT NULL,
  category        VARCHAR(20)   NOT NULL CHECK (category IN ('concert', 'conference', 'sports', 'theatre')),
  date_time       TIMESTAMPTZ   NOT NULL,
  ticket_price    NUMERIC(10,2) NOT NULL CHECK (ticket_price >= 0),
  seats_available INTEGER       NOT NULL CHECK (seats_available >= 0),
  created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bookings (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER       NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_id    INTEGER       NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  tickets     INTEGER       NOT NULL CHECK (tickets >= 1),
  total_price NUMERIC(12,2) NOT NULL CHECK (total_price >= 0),
  status      VARCHAR(10)   NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
  booked_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  cancelled_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_events_date_time ON events(date_time);
CREATE INDEX IF NOT EXISTS idx_bookings_user_id ON bookings(user_id);
