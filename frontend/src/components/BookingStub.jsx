import { dateParts, formatPrice } from '../lib/eventRules';
import { categoryStyle } from '../lib/categories';

/**
 * A booking shown as a kept ticket stub. Cancelled bookings are greyed out
 * and stamped "Void".
 */
export default function BookingStub({ booking, onCancel }) {
  const { event } = booking;
  const style = categoryStyle(event.category);
  const date = dateParts(event.dateTime);
  const cancelled = booking.status === 'cancelled';
  // A confirmed booking that can't be cancelled means its event has already started.
  const started = !cancelled && !booking.canCancel;

  return (
    <article
      className={`relative flex overflow-hidden rounded-xl bg-ticket shadow-[0_1px_0_var(--color-line)] ${
        cancelled ? 'opacity-70' : ''
      }`}
    >
      <div className={`${cancelled ? 'bg-ink-soft' : style.stub} w-2 shrink-0`} aria-hidden="true" />

      <div className="flex flex-1 flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
        <div className="min-w-0 flex-1">
          <p className="text-sm text-ink-soft">{date.full}</p>
          <h3 className="font-display text-lg font-bold leading-snug">{event.name}</h3>
          <p className="truncate text-sm text-ink-soft">{event.venue}</p>
        </div>

        <dl className="flex gap-6 text-sm sm:text-right">
          <div>
            <dt className="text-ink-soft">Booked</dt>
            <dd className="font-semibold">{`${booking.tickets} ${booking.tickets === 1 ? 'ticket' : 'tickets'}`}</dd>
          </div>
          <div>
            <dt className="text-ink-soft">Paid</dt>
            <dd className="font-semibold">{formatPrice(booking.totalPrice)}</dd>
          </div>
          <div>
            <dt className="text-ink-soft">Status</dt>
            <dd className={`font-semibold ${cancelled ? 'text-signal-dark' : 'text-sports'}`}>
              {cancelled ? 'Cancelled' : 'Confirmed'}
            </dd>
          </div>
        </dl>

        <div className="sm:w-36 sm:text-right">
          {booking.canCancel ? (
            <button type="button" className="btn-danger w-full sm:w-auto" onClick={() => onCancel(booking)}>
              Cancel booking
            </button>
          ) : (
            started && <p className="text-sm text-ink-soft">Event has started</p>
          )}
        </div>
      </div>

      {cancelled && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-6 top-1/2 -translate-y-1/2 -rotate-12 rounded-md border-4 border-signal/60 px-3 py-1 font-display text-3xl font-extrabold text-signal/60"
        >
          Void
        </span>
      )}
    </article>
  );
}
