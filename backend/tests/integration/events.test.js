const request = require('supertest');
const { createApp } = require('../../src/app');
const { setupTestDb } = require('../support/testDb');
const {
  createUser,
  createAdmin,
  eventPayload,
  insertEvent,
  daysFromNow,
} = require('../support/fixtures');

describe('Events API', () => {
  const db = setupTestDb();
  let app;
  let admin;
  let user;

  beforeAll(() => {
    app = createApp({ pool: db.pool });
  });

  beforeEach(async () => {
    admin = await createAdmin(db.pool);
    user = await createUser(db.pool);
  });

  describe('authentication', () => {
    it.each([
      ['get', '/api/events'],
      ['post', '/api/events'],
      ['put', '/api/events/1'],
      ['delete', '/api/events/1'],
    ])('%s %s requires a token', async (method, url) => {
      const res = await request(app)[method](url);
      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/events', () => {
    it('lets an admin create an event', async () => {
      const payload = eventPayload({ code: 'jazz-01', ticketPrice: 20, seatsAvailable: 50 });
      const res = await request(app).post('/api/events').set('Authorization', admin.auth).send(payload);

      expect(res.status).toBe(201);
      expect(res.body).toEqual({
        id: expect.any(Number),
        code: 'JAZZ-01',
        name: payload.name,
        venue: payload.venue,
        category: 'concert',
        dateTime: payload.dateTime,
        ticketPrice: 20,
        seatsAvailable: 50,
      });
    });

    it('forbids regular users', async () => {
      const res = await request(app).post('/api/events').set('Authorization', user.auth).send(eventPayload());
      expect(res.status).toBe(403);
    });

    it('rejects a duplicate event code (case-insensitive) with 409', async () => {
      await insertEvent(db.pool, { code: 'DUP-1' });
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', admin.auth)
        .send(eventPayload({ code: 'dup-1' }));

      expect(res.status).toBe(409);
      expect(res.body.error).toBe('An event with code DUP-1 already exists');
    });

    it('rejects invalid data with 400', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', admin.auth)
        .send(eventPayload({ category: 'circus', seatsAvailable: -1 }));
      expect(res.status).toBe(400);
      expect(res.body.details).toHaveProperty('category');
      expect(res.body.details).toHaveProperty('seatsAvailable');
    });
  });

  describe('GET /api/events', () => {
    it('lists only upcoming events, soonest first', async () => {
      await insertEvent(db.pool, { name: 'Later', dateTime: daysFromNow(20) });
      await insertEvent(db.pool, { name: 'Past', dateTime: daysFromNow(-1) });
      await insertEvent(db.pool, { name: 'Sooner', dateTime: daysFromNow(2) });

      const res = await request(app).get('/api/events').set('Authorization', user.auth);

      expect(res.status).toBe(200);
      expect(res.body.map((e) => e.name)).toEqual(['Sooner', 'Later']);
      expect(typeof res.body[0].ticketPrice).toBe('number');
    });
  });

  describe('PUT /api/events/:id', () => {
    it('lets an admin update some fields', async () => {
      const event = await insertEvent(db.pool, { name: 'Old', ticketPrice: 10 });
      const res = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', admin.auth)
        .send({ name: 'New', ticketPrice: 12.5 });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ id: event.id, name: 'New', ticketPrice: 12.5, code: event.code });
    });

    it('allows keeping the same code', async () => {
      const event = await insertEvent(db.pool, { code: 'SAME-1' });
      const res = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', admin.auth)
        .send({ code: 'same-1', venue: 'Hall 2' });
      expect(res.status).toBe(200);
    });

    it("rejects changing the code to another event's code with 409", async () => {
      await insertEvent(db.pool, { code: 'TAKEN-1' });
      const event = await insertEvent(db.pool, { code: 'MINE-1' });
      const res = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', admin.auth)
        .send({ code: 'TAKEN-1' });

      expect(res.status).toBe(409);
      expect(res.body.error).toBe('An event with code TAKEN-1 already exists');
      const { rows } = await db.pool.query('SELECT code FROM events WHERE id = $1', [event.id]);
      expect(rows[0].code).toBe('MINE-1');
    });

    it('returns 404 for an unknown event', async () => {
      const res = await request(app).put('/api/events/9999').set('Authorization', admin.auth).send({ name: 'X' });
      expect(res.status).toBe(404);
    });

    it('returns 400 for a non-numeric id', async () => {
      const res = await request(app).put('/api/events/abc').set('Authorization', admin.auth).send({ name: 'X' });
      expect(res.status).toBe(400);
    });

    it('forbids regular users', async () => {
      const event = await insertEvent(db.pool);
      const res = await request(app).put(`/api/events/${event.id}`).set('Authorization', user.auth).send({ name: 'X' });
      expect(res.status).toBe(403);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('lets an admin delete an event', async () => {
      const event = await insertEvent(db.pool);
      const res = await request(app).delete(`/api/events/${event.id}`).set('Authorization', admin.auth);

      expect(res.status).toBe(204);
      const { rowCount } = await db.pool.query('SELECT 1 FROM events WHERE id = $1', [event.id]);
      expect(rowCount).toBe(0);
    });

    it('returns 404 for an unknown event', async () => {
      const res = await request(app).delete('/api/events/9999').set('Authorization', admin.auth);
      expect(res.status).toBe(404);
    });

    it('forbids regular users', async () => {
      const event = await insertEvent(db.pool);
      const res = await request(app).delete(`/api/events/${event.id}`).set('Authorization', user.auth);
      expect(res.status).toBe(403);
    });
  });
});
