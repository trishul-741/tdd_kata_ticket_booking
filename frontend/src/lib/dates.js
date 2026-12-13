/**
 * Conversions between the browser's date inputs (local time, no zone) and
 * the ISO timestamps the API speaks.
 */

/** "2027-01-05" -> ISO timestamp of 00:00:00.000 local time that day. */
export function startOfDayIso(dateValue) {
  const [y, m, d] = dateValue.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0).toISOString();
}

/** "2027-01-05" -> ISO timestamp of 23:59:59.999 local time that day. */
export function endOfDayIso(dateValue) {
  const [y, m, d] = dateValue.split('-').map(Number);
  return new Date(y, m - 1, d, 23, 59, 59, 999).toISOString();
}

const pad = (n) => String(n).padStart(2, '0');

/** ISO timestamp -> "YYYY-MM-DDTHH:mm" for <input type="datetime-local">. */
export function toLocalInputValue(iso) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** "YYYY-MM-DDTHH:mm" (local) -> ISO timestamp. */
export const fromLocalInputValue = (value) => new Date(value).toISOString();
