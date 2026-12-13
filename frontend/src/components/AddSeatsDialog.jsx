import { useState } from 'react';
import Modal from './Modal';
import Field from './Field';

/** Admin dialog to release more seats for an event. */
export default function AddSeatsDialog({ event, onSubmit, onClose }) {
  const [seats, setSeats] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    const count = Number(seats);
    if (!Number.isInteger(count) || count < 1) {
      setError('Enter a whole number of at least 1');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await onSubmit(count);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <Modal title={`Add seats to ${event.name}`} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate>
        <p className="mb-4 text-sm text-ink-soft">{`${event.seatsAvailable} seats available now`}</p>
        <Field label="Seats to add" type="number" min="1" step="1" inputMode="numeric" value={seats} onChange={(e) => setSeats(e.target.value)} />
        {error && (
          <p role="alert" className="mt-3 text-sm text-signal-dark">
            {error}
          </p>
        )}
        <button type="submit" className="btn-primary mt-5 w-full" disabled={saving}>
          Add seats
        </button>
      </form>
    </Modal>
  );
}
