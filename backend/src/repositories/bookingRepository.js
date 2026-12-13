/**
 * Data access for bookings. Every method takes the `db` to run on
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
  };
}

module.exports = { createBookingRepository, toBooking };
