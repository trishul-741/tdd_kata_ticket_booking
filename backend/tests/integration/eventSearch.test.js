const request = require('supertest');
const { createApp } = require('../../src/app');
const { setupTestDb } = require('../support/testDb');
const { createUser, insertEvent, daysFromNow } = require('../support/fixtures');

describe('GET /api/events/search', () => {
  const db = setupTestDb();
  let app;
  let user;

  beforeAll(() => {
    app = createApp({ pool: db.pool });
  });

  beforeEach(async () => {
    user = await createUser(db.pool);
    await insertEvent(db.pool, {
      name: 'Rock Fest',
      venue: 'City Arena',
      category: 'concert',
      dateTime: daysFromNow(5),
      ticketPrice: 80,
    });
    await insertEvent(db.pool, {
      name: 'JS Conf',
      venue: 'Expo Centre',
      category: 'conference',
      dateTime: daysFromNow(15),
      ticketPrice: 200,
    });
    await insertEvent(db.pool, {
      name: 'Derby Day',
      venue: 'City Stadium',
      category: 'sports',
      dateTime: daysFromNow(30),
      ticketPrice: 35,
    });
    await insertEvent(db.pool, {
      name: 'Old Rock Gig',
      venue: 'City Arena',
      category: 'concert',
      dateTime: daysFromNow(-3),
      ticketPrice: 20,
    });
  });

  const search = (query) =>
    request(app).get('/api/events/search').query(query).set('Authorization', user.auth);
  const names = (res) => res.body.map((e) => e.name);

  it('requires authentication', async () => {
    const res = await request(app).get('/api/events/search');
    expect(res.status).toBe(401);
  });

  it('returns all upcoming events without filters', async () => {
    const res = await search({});
    expect(res.status).toBe(200);
    expect(names(res)).toEqual(['Rock Fest', 'JS Conf', 'Derby Day']);
  });

  it('matches part of the name, ignoring case', async () => {
    expect(names(await search({ name: 'rOcK' }))).toEqual(['Rock Fest']);
  });

  it('matches part of the venue', async () => {
    expect(names(await search({ venue: 'city' }))).toEqual(['Rock Fest', 'Derby Day']);
  });

  it('filters by category', async () => {
    expect(names(await search({ category: 'conference' }))).toEqual(['JS Conf']);
  });

  it('filters by date range (inclusive)', async () => {
    const res = await search({ from: daysFromNow(10), to: daysFromNow(31) });
    expect(names(res)).toEqual(['JS Conf', 'Derby Day']);
  });

  it('filters by price range (inclusive)', async () => {
    expect(names(await search({ minPrice: 35, maxPrice: 80 }))).toEqual(['Rock Fest', 'Derby Day']);
  });

  it('combines filters', async () => {
    expect(names(await search({ venue: 'city', maxPrice: 50 }))).toEqual(['Derby Day']);
  });

  it('treats SQL wildcards in text filters literally', async () => {
    expect(names(await search({ name: '%' }))).toEqual([]);
  });

  it('rejects invalid filters with 400', async () => {
    const res = await search({ category: 'circus', minPrice: 'abc' });
    expect(res.status).toBe(400);
    expect(res.body.details).toHaveProperty('category');
    expect(res.body.details).toHaveProperty('minPrice');
  });
});
