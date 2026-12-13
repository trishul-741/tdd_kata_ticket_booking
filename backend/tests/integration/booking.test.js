const request = require('supertest');
const { createApp } = require('../../src/app');
const { setupTestDb } = require('../support/testDb');
const {
  createUser,
  createAdmin,
  insertEvent,
  daysFromNow,
  seatsOf,
} = require('../support/fixtures');

describe('Booking API', () => {
  const db = setupTestDb();
  let app;
  let user;
  let admin;

  beforeAll(() => {
    app = createApp({ pool: db.pool });
  });

  beforeEach(async () => {
    user = await createUser(db.pool);
    admin = await createAdmin(db.pool);
  });

  const book = (eventId, body, auth = user.auth) =>
    request(app).post(`/api/events/${eventId}/book`).set('Authorization', auth).send(body);

  const bookingCount = async () => Number((await db.pool.query('SELECT COUNT(*) FROM bookings')).rows[0].count);

  describe('POST /api/events/:id/book', () => {
    it('requires authentication', async () => {
      const event = await insertEvent(db.pool);
      const res = await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });
      expect(res.status).toBe(401);
    });

    it('books tickets, stores the booking and decreases seats', async () => {
      const event = await insertEvent(db.pool, { ticketPrice: 49.99, seatsAvailable: 10 });

      const res = await book(event.id, { tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        id: expect.any(Number),
        userId: user.id,
        eventId: event.id,
        tickets: 3,
        totalPrice: 149.97,
        status: 'confirmed',
        bookedAt: expect.any(String),
        event: { id: event.id, name: event.name, seatsAvailable: 7 },
      });
      expect(await seatsOf(db.pool, event.id)).toBe(7);

      const { rows } = await db.pool.query('SELECT * FROM bookings');
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({ user_id: user.id, event_id: event.id, tickets: 3, status: 'confirmed' });
      expect(Number(rows[0].total_price)).toBe(149.97);
      expect(rows[0].booked_at).toBeInstanceOf(Date);
    });

    it('allows booking the very last seats', async () => {
      const event = await insertEvent(db.pool, { seatsAvailable: 2 });
      const res = await book(event.id, { tickets: 2 });
      expect(res.status).toBe(201);
      expect(await seatsOf(db.pool, event.id)).toBe(0);
    });

    it.each([
      ['zero', { tickets: 0 }],
      ['negative', { tickets: -1 }],
      ['fractional', { tickets: 1.5 }],
      ['missing', {}],
    ])('rejects %s ticket counts without changing seats', async (_label, body) => {
      const event = await insertEvent(db.pool, { seatsAvailable: 10 });

      const res = await book(event.id, body);

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/whole number of at least 1/);
      expect(await seatsOf(db.pool, event.id)).toBe(10);
      expect(await bookingCount()).toBe(0);
    });

    it('rejects more tickets than seats available without changing seats', async () => {
      const event = await insertEvent(db.pool, { seatsAvailable: 4 });

      const res = await book(event.id, { tickets: 5 });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Only 4 seats are available for this event');
      expect(await seatsOf(db.pool, event.id)).toBe(4);
      expect(await bookingCount()).toBe(0);
    });

    it('rejects booking a sold-out event', async () => {
      const event = await insertEvent(db.pool, { seatsAvailable: 0 });
      const res = await book(event.id, { tickets: 1 });
      expect(res.status).toBe(400);
      expect(res.body.error).toBe('This event is sold out');
    });

    it('rejects booking an event that has already started', async () => {
      const event = await insertEvent(db.pool, { dateTime: daysFromNow(-1), seatsAvailable: 10 });

      const res = await book(event.id, { tickets: 1 });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('This event has already started and can no longer be booked');
      expect(await seatsOf(db.pool, event.id)).toBe(10);
    });

    it('returns 404 for an unknown event', async () => {
      const res = await book(9999, { tickets: 1 });
      expect(res.status).toBe(404);
    });

    it('never oversells under concurrent bookings', async () => {
      const event = await insertEvent(db.pool, { seatsAvailable: 10 });
      const buyers = await Promise.all([1, 2, 3, 4, 5].map(() => createUser(db.pool)));

      const results = await Promise.all(buyers.map((b) => book(event.id, { tickets: 3 }, b.auth)));

      const succeeded = results.filter((r) => r.status === 201);
      expect(succeeded).toHaveLength(3);
      expect(results.filter((r) => r.status === 400)).toHaveLength(2);
      expect(await seatsOf(db.pool, event.id)).toBe(1);
      expect(await bookingCount()).toBe(3);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    const addSeats = (eventId, body, auth = admin.auth) =>
      request(app).post(`/api/events/${eventId}/add-seats`).set('Authorization', auth).send(body);

    it('lets an admin add seats', async () => {
      const event = await insertEvent(db.pool, { seatsAvailable: 10 });

      const res = await addSeats(event.id, { seats: 50 });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ id: event.id, seatsAvailable: 60 });
      expect(await seatsOf(db.pool, event.id)).toBe(60);
    });

    it('forbids regular users', async () => {
      const event = await insertEvent(db.pool, { seatsAvailable: 10 });
      const res = await addSeats(event.id, { seats: 5 }, user.auth);
      expect(res.status).toBe(403);
      expect(await seatsOf(db.pool, event.id)).toBe(10);
    });

    it.each([{ seats: 0 }, { seats: -5 }, { seats: 2.5 }, {}])('rejects %p with 400', async (body) => {
      const event = await insertEvent(db.pool, { seatsAvailable: 10 });
      const res = await addSeats(event.id, body);
      expect(res.status).toBe(400);
      expect(await seatsOf(db.pool, event.id)).toBe(10);
    });

    it('returns 404 for an unknown event', async () => {
      const res = await addSeats(9999, { seats: 5 });
      expect(res.status).toBe(404);
    });
  });
});
