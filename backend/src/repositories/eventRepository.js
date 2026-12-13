/**
 * Data access for events.
 * Methods accept an optional `db` (pool or transaction client) so that
 * services can compose several calls inside one transaction.
 */

/** Maps a database row to the API representation of an event. */
const toEvent = (row) =>
  row && {
    id: row.id,
    code: row.code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    dateTime: row.date_time.toISOString(),
    ticketPrice: Number(row.ticket_price),
    seatsAvailable: row.seats_available,
  };

/** API field name -> column name, used to build UPDATE statements safely. */
const COLUMNS = {
  code: 'code',
  name: 'name',
  venue: 'venue',
  category: 'category',
  dateTime: 'date_time',
  ticketPrice: 'ticket_price',
  seatsAvailable: 'seats_available',
};

function createEventRepository(pool) {
  return {
    async create(event) {
      const { rows } = await pool.query(
        `INSERT INTO events (code, name, venue, category, date_time, ticket_price, seats_available)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [
          event.code,
          event.name,
          event.venue,
          event.category,
          event.dateTime,
          event.ticketPrice,
          event.seatsAvailable,
        ],
      );
      return toEvent(rows[0]);
    },

    async findUpcoming() {
      const { rows } = await pool.query(
        'SELECT * FROM events WHERE date_time > NOW() ORDER BY date_time ASC, id ASC',
      );
      return rows.map(toEvent);
    },

    async findById(id, db = pool) {
      const { rows } = await db.query('SELECT * FROM events WHERE id = $1', [id]);
      return toEvent(rows[0]) || null;
    },

    /** Updates only the given fields; returns null when the event does not exist. */
    async update(id, changes) {
      const fields = Object.keys(changes);
      const assignments = fields.map((field, i) => `${COLUMNS[field]} = $${i + 2}`);
      const { rows } = await pool.query(
        `UPDATE events SET ${assignments.join(', ')}, updated_at = NOW()
         WHERE id = $1
         RETURNING *`,
        [id, ...fields.map((field) => changes[field])],
      );
      return toEvent(rows[0]) || null;
    },

    /** Returns true when a row was deleted. */
    async delete(id) {
      const { rowCount } = await pool.query('DELETE FROM events WHERE id = $1', [id]);
      return rowCount > 0;
    },
  };
}

module.exports = { createEventRepository, toEvent };
