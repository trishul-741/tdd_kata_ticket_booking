import { useState } from 'react';
import Modal from './Modal';
import Field from './Field';
import { CATEGORIES } from '../lib/eventRules';
import { CATEGORY_STYLES } from '../lib/categories';
import { fromLocalInputValue, toLocalInputValue } from '../lib/dates';

function initialForm(event) {
  if (!event) {
    return { code: '', name: '', venue: '', category: 'concert', dateTime: '', ticketPrice: '', seatsAvailable: '' };
  }
  return {
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    dateTime: toLocalInputValue(event.dateTime),
    ticketPrice: String(event.ticketPrice),
    seatsAvailable: String(event.seatsAvailable),
  };
}

/** Converts form strings into the API payload. */
const toPayload = (form) => ({
  code: form.code.trim(),
  name: form.name.trim(),
  venue: form.venue.trim(),
  category: form.category,
  dateTime: fromLocalInputValue(form.dateTime),
  ticketPrice: Number(form.ticketPrice),
  seatsAvailable: Number(form.seatsAvailable),
});

/** Admin form to add a new event or edit an existing one. */
export default function EventFormDialog({ event, onSubmit, onClose }) {
  const editing = Boolean(event);
  const [form, setForm] = useState(() => initialForm(event));
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setFieldErrors({});
    try {
      await onSubmit(toPayload(form));
    } catch (err) {
      if (err.details) setFieldErrors(err.details);
      else setError(err.message);
      setSaving(false);
    }
  }

  return (
    <Modal title={editing ? 'Edit event' : 'Add event'} onClose={onClose} width="max-w-xl">
      <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Event code" hint="Letters, digits, - or _" required value={form.code} onChange={set('code')} error={fieldErrors.code} />
        <Field label="Category" as="select" value={form.category} onChange={set('category')} error={fieldErrors.category}>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_STYLES[c].label}
            </option>
          ))}
        </Field>
        <Field label="Name" className="sm:col-span-2" required value={form.name} onChange={set('name')} error={fieldErrors.name} />
        <Field label="Venue" className="sm:col-span-2" required value={form.venue} onChange={set('venue')} error={fieldErrors.venue} />
        <Field
          label="Date and time"
          className="sm:col-span-2"
          type="datetime-local"
          required
          value={form.dateTime}
          onChange={set('dateTime')}
          error={fieldErrors.dateTime}
        />
        <Field
          label="Ticket price (₹)"
          type="number"
          min="0"
          step="0.01"
          required
          value={form.ticketPrice}
          onChange={set('ticketPrice')}
          error={fieldErrors.ticketPrice}
        />
        <Field
          label="Seats available"
          type="number"
          min="0"
          step="1"
          required
          value={form.seatsAvailable}
          onChange={set('seatsAvailable')}
          error={fieldErrors.seatsAvailable}
        />

        {error && (
          <p role="alert" className="rounded-md bg-signal/10 px-3 py-2 text-sm text-signal-dark sm:col-span-2">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-3 sm:col-span-2">
          <button type="button" className="btn-quiet" onClick={onClose}>
            Discard
          </button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {editing ? 'Save changes' : 'Add event'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
