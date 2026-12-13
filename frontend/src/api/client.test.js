import { createApiClient, ApiError } from './client';

/** Builds a fake fetch that records calls and answers with the given status/body. */
function fakeFetch(status, body) {
  const fn = vi.fn(async () => ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  }));
  return fn;
}

describe('api client', () => {
  it('sends JSON with the bearer token and returns the parsed body', async () => {
    const fetchImpl = fakeFetch(201, { id: 9 });
    const api = createApiClient({ baseUrl: 'http://api', getToken: () => 'tok', fetchImpl });

    const result = await api.request('/api/events', { method: 'POST', body: { name: 'X' } });

    expect(result).toEqual({ id: 9 });
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe('http://api/api/events');
    expect(init.method).toBe('POST');
    expect(init.headers).toMatchObject({ 'Content-Type': 'application/json', Authorization: 'Bearer tok' });
    expect(JSON.parse(init.body)).toEqual({ name: 'X' });
  });

  it('omits the Authorization header when logged out', async () => {
    const fetchImpl = fakeFetch(200, []);
    const api = createApiClient({ getToken: () => null, fetchImpl });
    await api.request('/api/events');
    expect(fetchImpl.mock.calls[0][1].headers).not.toHaveProperty('Authorization');
  });

  it('returns null for 204 No Content', async () => {
    const api = createApiClient({ fetchImpl: fakeFetch(204) });
    await expect(api.request('/api/events/1', { method: 'DELETE' })).resolves.toBeNull();
  });

  it('throws an ApiError carrying the server message, status and details', async () => {
    const api = createApiClient({
      fetchImpl: fakeFetch(400, { error: 'Validation failed', details: { name: 'Name is required' } }),
    });

    const error = await api.request('/api/events', { method: 'POST' }).catch((e) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error.message).toBe('Validation failed');
    expect(error.status).toBe(400);
    expect(error.details).toEqual({ name: 'Name is required' });
  });

  it('notifies onUnauthorized when the server answers 401', async () => {
    const onUnauthorized = vi.fn();
    const api = createApiClient({ fetchImpl: fakeFetch(401, { error: 'Session expired' }), onUnauthorized });

    await expect(api.request('/api/bookings/me')).rejects.toThrow('Session expired');
    expect(onUnauthorized).toHaveBeenCalled();
  });

  it('reports network failures in plain words', async () => {
    const api = createApiClient({
      fetchImpl: vi.fn(async () => {
        throw new TypeError('Failed to fetch');
      }),
    });
    await expect(api.request('/api/events')).rejects.toThrow(
      "Can't reach the server. Check your connection and try again.",
    );
  });

  describe('endpoint helpers', () => {
    let fetchImpl;
    let api;
    const lastCall = () => {
      const [url, init] = fetchImpl.mock.calls.at(-1);
      return { url, method: init.method, body: init.body && JSON.parse(init.body) };
    };

    beforeEach(() => {
      fetchImpl = fakeFetch(200, {});
      api = createApiClient({ fetchImpl });
    });

    it.each([
      ['login', () => api.login({ email: 'a@b.co', password: 'p' }), 'POST', '/api/auth/login'],
      ['register', () => api.register({ name: 'A' }), 'POST', '/api/auth/register'],
      ['listEvents', () => api.listEvents(), 'GET', '/api/events'],
      ['searchEvents', () => api.searchEvents({ category: 'sports' }), 'GET', '/api/events/search?category=sports'],
      ['createEvent', () => api.createEvent({ name: 'E' }), 'POST', '/api/events'],
      ['updateEvent', () => api.updateEvent(3, { name: 'E' }), 'PUT', '/api/events/3'],
      ['deleteEvent', () => api.deleteEvent(3), 'DELETE', '/api/events/3'],
      ['addSeats', () => api.addSeats(3, 20), 'POST', '/api/events/3/add-seats'],
      ['bookTickets', () => api.bookTickets(3, 2), 'POST', '/api/events/3/book'],
      ['myBookings', () => api.myBookings(), 'GET', '/api/bookings/me'],
      ['cancelBooking', () => api.cancelBooking(8), 'POST', '/api/bookings/8/cancel'],
    ])('%s calls %s %s', async (_name, call, method, url) => {
      await call();
      expect(lastCall()).toMatchObject({ method, url });
    });

    it('sends the ticket and seat counts in the expected shape', async () => {
      await api.bookTickets(3, 2);
      expect(lastCall().body).toEqual({ tickets: 2 });
      await api.addSeats(3, 50);
      expect(lastCall().body).toEqual({ seats: 50 });
    });
  });
});
