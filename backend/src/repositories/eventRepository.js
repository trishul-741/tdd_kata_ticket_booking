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

/** Escapes LIKE wildcards so user input is matched literally. */
const escapeLike = (text) => text.replace(/[\\%_]/g, (ch) => `\\${ch}`);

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

    findUpcoming() {
      return this.search({});
    },

    /**
     * Upcoming events matching every given filter (all optional):
     * name/venue (partial, case-insensitive), category, from/to, minPrice/maxPrice.
     */
    async search(filters) {
      const conditions = ['date_time > NOW()'];
      const params = [];
      const addCondition = (sqlWithPlaceholder, value) => {
        params.push(value);
        conditions.push(sqlWithPlaceholder.replace('?', `$${params.length}`));
      };

      if (filters.name) addCondition("name ILIKE ? ESCAPE '\\'", `%${escapeLike(filters.name)}%`);
      if (filters.venue) addCondition("venue ILIKE ? ESCAPE '\\'", `%${escapeLike(filters.venue)}%`);
      if (filters.category) addCondition('category = ?', filters.category);
      if (filters.from) addCondition('date_time >= ?', filters.from);
      if (filters.to) addCondition('date_time <= ?', filters.to);
      if (filters.minPrice !== undefined) addCondition('ticket_price >= ?', filters.minPrice);
      if (filters.maxPrice !== undefined) addCondition('ticket_price <= ?', filters.maxPrice);

      const { rows } = await pool.query(
        `SELECT * FROM events WHERE ${conditions.join(' AND ')} ORDER BY date_time ASC, id ASC`,
        params,
      );
      return rows.map(toEvent);
    },

    async findById(id, db = pool) {
      const { rows } = await db.query('SELECT * FROM events WHERE id = $1', [id]);
      return toEvent(rows[0]) || null;
    },

    /**
     * Reads an event and locks its row until the surrounding transaction ends,
     * so concurrent bookings of the same event are serialised.
     */
    async findByIdForUpdate(id, db) {
      const { rows } = await db.query('SELECT * FROM events WHERE id = $1 FOR UPDATE', [id]);
      return toEvent(rows[0]) || null;
    },

    /** Adds `delta` (may be negative) to seats_available; returns the updated event or null. */
    async changeSeats(id, delta, db = pool) {
      const { rows } = await db.query(
        `UPDATE events SET seats_available = seats_available + $2, updated_at = NOW()
         WHERE id = $1
         RETURNING *`,
        [id, delta],
      );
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
