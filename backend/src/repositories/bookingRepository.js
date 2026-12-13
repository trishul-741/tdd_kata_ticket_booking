/**
 * Data access for bookings. Methods take an optional `db` to run on
 * (pool or transaction client) so booking flows can stay atomic.
 */

/** Maps a booking row to its API representation. */
const toBooking = (row) =>
  row && {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    tickets: row.tickets,
    totalPrice: Number(row.total_price),
    status: row.status,
    bookedAt: row.booked_at.toISOString(),
    cancelledAt: row.cancelled_at ? row.cancelled_at.toISOString() : null,
  };

/** Maps a booking row joined with `event_*` columns to a booking with an event summary. */
const toBookingWithEvent = (row) => ({
  ...toBooking(row),
  event: {
    id: row.event_id,
    code: row.event_code,
    name: row.event_name,
    venue: row.event_venue,
    category: row.event_category,
    dateTime: row.event_date_time.toISOString(),
    ticketPrice: Number(row.event_ticket_price),
  },
});

const SELECT_WITH_EVENT = `
  SELECT b.*,
         e.code         AS event_code,
         e.name         AS event_name,
         e.venue        AS event_venue,
         e.category     AS event_category,
         e.date_time    AS event_date_time,
         e.ticket_price AS event_ticket_price
  FROM bookings b
  JOIN events e ON e.id = b.event_id`;

function createBookingRepository(pool) {
  return {
    /** Inserts a confirmed booking; total price is computed by the caller from the locked event. */
    async create({ userId, eventId, tickets, totalPrice }, db = pool) {
      const { rows } = await db.query(
        `INSERT INTO bookings (user_id, event_id, tickets, total_price, status)
         VALUES ($1, $2, $3, $4, 'confirmed')
         RETURNING *`,
        [userId, eventId, tickets, totalPrice],
      );
      return toBooking(rows[0]);
    },

    async findByUser(userId) {
      const { rows } = await pool.query(
        `${SELECT_WITH_EVENT} WHERE b.user_id = $1 ORDER BY b.booked_at DESC, b.id DESC`,
        [userId],
      );
      return rows.map(toBookingWithEvent);
    },

    /** Reads a booking with its event and locks the booking row for the transaction. */
    async findByIdForUpdate(id, db) {
      const { rows } = await db.query(`${SELECT_WITH_EVENT} WHERE b.id = $1 FOR UPDATE OF b`, [id]);
      return rows[0] ? toBookingWithEvent(rows[0]) : null;
    },

    async markCancelled(id, db = pool) {
      const { rows } = await db.query(
        `UPDATE bookings SET status = 'cancelled', cancelled_at = NOW()
         WHERE id = $1
         RETURNING *`,
        [id],
      );
      return toBooking(rows[0]);
    },
  };
}

module.exports = { createBookingRepository, toBooking };
