import { useState } from 'react';
import Modal from './Modal';
import { dateParts, formatPrice, ticketLimit } from '../lib/eventRules';

const plural = (count) => `${count} ${count === 1 ? 'ticket' : 'tickets'}`;

/** Lets the user pick how many tickets to book and confirms the booking. */
export default function BookingDialog({ event, onConfirm, onClose }) {
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const max = ticketLimit(event);
  const total = (Math.round(event.ticketPrice * 100) * tickets) / 100;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onConfirm(tickets);
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  }

  return (
    <Modal title={`Book ${event.name}`} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <p className="text-sm text-ink-soft">
          {event.venue}
          <br />
          {dateParts(event.dateTime).full}
        </p>

        <div className="mt-6 flex items-center justify-between gap-4">
          <label htmlFor="ticket-count" className="font-semibold">
            Tickets
          </label>
          <div className="flex items-center rounded-lg border border-line">
            <StepButton label="Remove a ticket" disabled={tickets <= 1} onClick={() => setTickets((t) => t - 1)}>
              −
            </StepButton>
            <input
              id="ticket-count"
              readOnly
              value={String(tickets)}
              aria-live="polite"
              className="w-12 border-x border-line bg-transparent py-2 text-center font-display text-xl font-bold focus:outline-none"
            />
            <StepButton label="Add a ticket" disabled={tickets >= max} onClick={() => setTickets((t) => t + 1)}>
              +
            </StepButton>
          </div>
        </div>
        <p className="mt-2 text-right text-xs text-ink-soft">
          {formatPrice(event.ticketPrice)} each, up to {plural(max)} per booking
        </p>

        <div className="mt-6 flex items-baseline justify-between border-t border-dashed border-line pt-4">
          <span className="text-ink-soft">Total</span>
          <span className="font-display text-3xl font-bold">{formatPrice(total)}</span>
        </div>

        {error && (
          <p role="alert" className="mt-4 rounded-md bg-signal/10 px-3 py-2 text-sm text-signal-dark">
            {error}
          </p>
        )}

        <button type="submit" className="btn-primary mt-6 w-full py-3 text-base" disabled={submitting}>
          {submitting ? 'Booking…' : `Book ${plural(tickets)}`}
        </button>
      </form>
    </Modal>
  );
}

function StepButton({ label, disabled, onClick, children }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="px-4 py-2 text-xl font-semibold text-ink disabled:text-line"
    >
      {children}
    </button>
  );
}
