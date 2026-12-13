import { bookingAvailability, dateParts, formatPrice } from '../lib/eventRules';
import { categoryStyle } from '../lib/categories';

const LOW_SEATS = 10;

function seatsLabel(seats) {
  if (seats <= 0) return 'No seats left';
  return `${seats} ${seats === 1 ? 'seat' : 'seats'} left`;
}

/**
 * One event drawn as a ticket: a coloured date stub, a perforated tear line
 * and the ticket body with price, seats and the Book action.
 */
export default function EventTicket({ event, onBook, isAdmin = false, onEdit, onAddSeats, onDelete, now }) {
  const style = categoryStyle(event.category);
  const date = dateParts(event.dateTime);
  const { canBook, reason } = bookingAvailability(event, now);
  const lowSeats = event.seatsAvailable > 0 && event.seatsAvailable <= LOW_SEATS;

  return (
    <article className="flex min-h-44 rounded-xl bg-ticket shadow-[0_1px_0_var(--color-line),0_8px_24px_-12px_rgb(27_36_64/0.25)]">
      <div
        className={`${style.stub} flex w-24 shrink-0 flex-col items-center justify-center rounded-l-xl px-2 text-white sm:w-28`}
      >
        <span className="text-sm font-medium">{date.month}</span>
        <span className="font-display text-5xl font-extrabold leading-none tracking-tight">{date.day}</span>
        <span className="mt-2 text-xs opacity-90">{date.weekday}</span>
        <span className="text-xs opacity-90">{date.time}</span>
      </div>

      <div className="perforation flex min-w-0 flex-1 flex-col p-4 sm:p-5">
        <p className={`text-sm font-semibold ${style.text}`}>{style.label}</p>
        <h3 className="mt-0.5 font-display text-xl font-bold leading-snug text-balance">{event.name}</h3>
        <p className="mt-1 truncate text-sm text-ink-soft">{event.venue}</p>

        <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-4">
          <div>
            <p className="font-display text-2xl font-bold">{formatPrice(event.ticketPrice)}</p>
            <p className={`text-sm ${lowSeats ? 'font-semibold text-signal-dark' : 'text-ink-soft'}`}>
              {seatsLabel(event.seatsAvailable)}
            </p>
          </div>
          <button type="button" className="btn-primary min-w-28" disabled={!canBook} onClick={() => onBook(event)}>
            {canBook ? 'Book' : reason}
          </button>
        </div>

        {isAdmin && (
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 border-t border-line pt-3 text-sm">
            <span className="w-full text-ink-soft sm:w-auto">{event.code}</span>
            <AdminAction label={`Edit ${event.name}`} onClick={() => onEdit(event)}>
              Edit
            </AdminAction>
            <AdminAction label={`Add seats to ${event.name}`} onClick={() => onAddSeats(event)}>
              Add seats
            </AdminAction>
            <AdminAction label={`Delete ${event.name}`} onClick={() => onDelete(event)} danger>
              Delete
            </AdminAction>
          </div>
        )}
      </div>
    </article>
  );
}

function AdminAction({ label, onClick, danger = false, children }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={`font-semibold underline-offset-4 hover:underline ${danger ? 'text-signal-dark' : 'text-ink'}`}
    >
      {children}
    </button>
  );
}
