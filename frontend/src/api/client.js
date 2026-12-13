/**
 * Thin wrapper around fetch for the ticket booking API.
 * Every call returns parsed JSON or throws an ApiError with the server's message.
 */
import { toQueryString } from '../lib/eventRules';

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

const NETWORK_ERROR = "Can't reach the server. Check your connection and try again.";

export function createApiClient({
  baseUrl = '',
  getToken = () => null,
  onUnauthorized = () => {},
  fetchImpl = (...args) => fetch(...args),
} = {}) {
  async function request(path, { method = 'GET', body } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    let response;
    try {
      response = await fetchImpl(`${baseUrl}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new ApiError(NETWORK_ERROR, 0);
    }

    if (response.status === 204) return null;
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      if (response.status === 401) onUnauthorized();
      throw new ApiError(data.error || `Request failed (${response.status})`, response.status, data.details);
    }
    return data;
  }

  return {
    request,

    login: (credentials) => request('/api/auth/login', { method: 'POST', body: credentials }),
    register: (details) => request('/api/auth/register', { method: 'POST', body: details }),

    listEvents: () => request('/api/events'),
    searchEvents: (filters) => request(`/api/events/search${toQueryString(filters)}`),
    createEvent: (event) => request('/api/events', { method: 'POST', body: event }),
    updateEvent: (id, changes) => request(`/api/events/${id}`, { method: 'PUT', body: changes }),
    deleteEvent: (id) => request(`/api/events/${id}`, { method: 'DELETE' }),
    addSeats: (id, seats) => request(`/api/events/${id}/add-seats`, { method: 'POST', body: { seats } }),

    bookTickets: (eventId, tickets) => request(`/api/events/${eventId}/book`, { method: 'POST', body: { tickets } }),
    myBookings: () => request('/api/bookings/me'),
    cancelBooking: (id) => request(`/api/bookings/${id}/cancel`, { method: 'POST' }),
  };
}
