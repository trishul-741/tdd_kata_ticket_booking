const request = require('supertest');
const { createApp } = require('../../src/app');
const { setupTestDb } = require('../support/testDb');
const {
  createUser,
  insertEvent,
  insertBooking,
  daysFromNow,
  seatsOf,
} = require('../support/fixtures');

describe('My bookings and cancellation', () => {
  const db = setupTestDb();
  let app;
  let alice;
  let bob;

  beforeAll(() => {
    app = createApp({ pool: db.pool });
  });

  beforeEach(async () => {
    alice = await createUser(db.pool, { name: 'Alice' });
    bob = await createUser(db.pool, { name: 'Bob' });
  });

  const book = (eventId, tickets, auth = alice.auth) =>
    request(app).post(`/api/events/${eventId}/book`).set('Authorization', auth).send({ tickets });
  const myBookings = (auth = alice.auth) => request(app).get('/api/bookings/me').set('Authorization', auth);
  const cancel = (bookingId, auth = alice.auth) =>
    request(app).post(`/api/bookings/${bookingId}/cancel`).set('Authorization', auth);

  describe('GET /api/bookings/me', () => {
    it('requires authentication', async () => {
      expect((await request(app).get('/api/bookings/me')).status).toBe(401);
    });

    it("lists only the logged-in user's bookings, newest first, with event details", async () => {
      const concert = await insertEvent(db.pool, { name: 'Concert', ticketPrice: 10 });
      const match = await insertEvent(db.pool, { name: 'Match', ticketPrice: 25 });
      await book(concert.id, 2);
      await book(match.id, 1);
      await book(concert.id, 1, bob.auth);

      const res = await myBookings();

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
      expect(res.body.map((b) => b.event.name)).toEqual(['Match', 'Concert']);
      expect(res.body[1]).toMatchObject({
        tickets: 2,
        totalPrice: 20,
        status: 'confirmed',
        canCancel: true,
        event: {
          id: concert.id,
          name: 'Concert',
          venue: concert.venue,
          category: concert.category,
          dateTime: concert.dateTime,
          ticketPrice: 10,
        },
      });
    });

    it('keeps the price paid even if the ticket price changes later', async () => {
      const event = await insertEvent(db.pool, { ticketPrice: 10 });
      await book(event.id, 3);
      await db.pool.query('UPDATE events SET ticket_price = 99 WHERE id = $1', [event.id]);

      const [booking] = (await myBookings()).body;
      expect(booking.totalPrice).toBe(30);
    });

    it('marks bookings that can no longer be cancelled', async () => {
      const past = await insertEvent(db.pool, { dateTime: daysFromNow(-2) });
      await insertBooking(db.pool, { userId: alice.id, eventId: past.id });

      const [booking] = (await myBookings()).body;
      expect(booking.canCancel).toBe(false);
    });

    it('returns an empty list for a user without bookings', async () => {
      const res = await myBookings(bob.auth);
      expect(res.body).toEqual([]);
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('cancels the booking and returns its tickets to the event', async () => {
      const event = await insertEvent(db.pool, { seatsAvailable: 10 });
      const { body: booking } = await book(event.id, 4);
      expect(await seatsOf(db.pool, event.id)).toBe(6);

      const res = await cancel(booking.id);

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        id: booking.id,
        status: 'cancelled',
        cancelledAt: expect.any(String),
        canCancel: false,
      });
      expect(await seatsOf(db.pool, event.id)).toBe(10);
    });

    it('cannot cancel the same booking twice', async () => {
      const event = await insertEvent(db.pool, { seatsAvailable: 10 });
      const { body: booking } = await book(event.id, 4);
      await cancel(booking.id);

      const res = await cancel(booking.id);

      expect(res.status).toBe(409);
      expect(res.body.error).toBe('This booking has already been cancelled');
      expect(await seatsOf(db.pool, event.id)).toBe(10);
    });

    it("forbids cancelling someone else's booking", async () => {
      const event = await insertEvent(db.pool, { seatsAvailable: 10 });
      const { body: booking } = await book(event.id, 2);

      const res = await cancel(booking.id, bob.auth);

      expect(res.status).toBe(403);
      expect(res.body.error).toBe('You can only cancel your own bookings');
      expect(await seatsOf(db.pool, event.id)).toBe(8);
    });

    it('cannot cancel after the event has started', async () => {
      const event = await insertEvent(db.pool, { dateTime: daysFromNow(-1), seatsAvailable: 5 });
      const bookingId = await insertBooking(db.pool, { userId: alice.id, eventId: event.id, tickets: 2 });

      const res = await cancel(bookingId);

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Bookings cannot be cancelled after the event has started');
      expect(await seatsOf(db.pool, event.id)).toBe(5);
    });

    it('returns 404 for an unknown booking', async () => {
      expect((await cancel(9999)).status).toBe(404);
    });

    it('returns 400 for a malformed id', async () => {
      expect((await cancel('abc')).status).toBe(400);
    });

    it('requires authentication', async () => {
      expect((await request(app).post('/api/bookings/1/cancel')).status).toBe(401);
    });
  });
});
