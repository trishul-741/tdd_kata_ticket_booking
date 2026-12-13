const request = require('supertest');
const { createApp } = require('../../src/app');
const { setupTestDb } = require('../support/testDb');

describe('Auth API', () => {
  const db = setupTestDb();
  let app;

  beforeAll(() => {
    app = createApp({ pool: db.pool });
  });

  const newUser = { name: 'Asha Rao', email: 'asha@example.com', password: 'secret123' };
  const register = (body = newUser) => request(app).post('/api/auth/register').send(body);
  const login = (body) => request(app).post('/api/auth/login').send(body);

  describe('POST /api/auth/register', () => {
    it('creates a user and returns a token without exposing the password', async () => {
      const res = await register();

      expect(res.status).toBe(201);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toEqual({
        id: expect.any(Number),
        name: 'Asha Rao',
        email: 'asha@example.com',
        role: 'user',
      });
      expect(JSON.stringify(res.body)).not.toMatch(/secret123|password/i);
    });

    it('stores a hashed password, never the plain text', async () => {
      await register();
      const { rows } = await db.pool.query('SELECT password_hash FROM users');
      expect(rows[0].password_hash).not.toBe('secret123');
      expect(rows[0].password_hash).toMatch(/^\$2[aby]\$/);
    });

    it('ignores any attempt to self-assign the admin role', async () => {
      const res = await register({ ...newUser, role: 'admin' });
      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('user');
    });

    it('rejects a duplicate email (case-insensitive) with 409', async () => {
      await register();
      const res = await register({ ...newUser, email: 'ASHA@example.com' });
      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/already registered/i);
    });

    it('rejects invalid input with 400 and field details', async () => {
      const res = await register({ name: '', email: 'nope', password: '123' });
      expect(res.status).toBe(400);
      expect(Object.keys(res.body.details)).toEqual(
        expect.arrayContaining(['name', 'email', 'password']),
      );
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await register();
    });

    it('returns a token and the user for valid credentials', async () => {
      const res = await login({ email: 'Asha@Example.com', password: 'secret123' });
      expect(res.status).toBe(200);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user.email).toBe('asha@example.com');
    });

    it('rejects a wrong password with 401', async () => {
      const res = await login({ email: 'asha@example.com', password: 'wrong-pass' });
      expect(res.status).toBe(401);
      expect(res.body.error).toBe('Invalid email or password');
    });

    it('rejects an unknown email with the same 401 message', async () => {
      const res = await login({ email: 'ghost@example.com', password: 'secret123' });
      expect(res.status).toBe(401);
      expect(res.body.error).toBe('Invalid email or password');
    });

    it('rejects missing credentials with 400', async () => {
      const res = await login({ email: 'asha@example.com' });
      expect(res.status).toBe(400);
    });
  });
});
