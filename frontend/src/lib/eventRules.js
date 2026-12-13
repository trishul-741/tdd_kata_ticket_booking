/**
 * Pure helpers shared by pages and components. They mirror the backend's
 * booking rules so the UI can disable actions before a request is made;
 * the server remains the source of truth.
 */

/** Largest number of tickets offered in one booking, to keep the picker usable. */
export const MAX_TICKETS_PER_BOOKING = 10;

export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];

/** True once the event's start time has been reached. */
export const hasStarted = (event, now = new Date()) => new Date(event.dateTime) <= now;

/** Whether the "Book" action is available, and if not, a short reason to show on the button. */
export function bookingAvailability(event, now = new Date()) {
  if (hasStarted(event, now)) return { canBook: false, reason: 'Already started' };
  if (event.seatsAvailable <= 0) return { canBook: false, reason: 'Sold out' };
  return { canBook: true, reason: null };
}

/** Highest ticket count the picker should allow for this event. */
export const ticketLimit = (event) => Math.min(MAX_TICKETS_PER_BOOKING, event.seatsAvailable);

const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/** ₹1,499 / ₹49.50 / Free */
export function formatPrice(amount) {
  if (amount === 0) return 'Free';
  const hasPaise = Math.round(amount * 100) % 100 !== 0;
  return hasPaise
    ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2 }).format(amount)
    : rupees.format(amount);
}

/** Splits an ISO date into the pieces shown on a ticket stub, in the viewer's time zone. */
export function dateParts(iso) {
  const date = new Date(iso);
  return {
    day: date.toLocaleDateString('en-IN', { day: '2-digit' }),
    month: date.toLocaleDateString('en-IN', { month: 'short' }),
    weekday: date.toLocaleDateString('en-IN', { weekday: 'short' }),
    time: date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }),
    full: date.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }),
  };
}

/** Builds "?a=1&b=2" from an object, skipping blank values. */
export function toQueryString(params) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      search.set(key, String(value).trim());
    }
  }
  const query = search.toString();
  return query ? `?${query}` : '';
}
