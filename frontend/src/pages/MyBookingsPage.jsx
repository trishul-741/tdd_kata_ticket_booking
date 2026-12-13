import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import BookingStub from '../components/BookingStub';
import ConfirmDialog from '../components/ConfirmDialog';
import Notice from '../components/Notice';
import { useNotice } from '../hooks/useNotice';
import { useApi } from '../context/ApiContext';

/** The signed-in user's bookings, newest first, with cancellation. */
export default function MyBookingsPage() {
  const api = useApi();
  const { notice, show, dismiss } = useNotice();
  const [bookings, setBookings] = useState([]);
  const [status, setStatus] = useState('loading');
  const [loadError, setLoadError] = useState('');
  const [toCancel, setToCancel] = useState(null);

  const load = useCallback(async () => {
    try {
      setBookings(await api.myBookings());
      setStatus('ready');
    } catch (err) {
      setLoadError(err.message);
      setStatus('error');
    }
  }, [api]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCancel() {
    const cancelled = await api.cancelBooking(toCancel.id);
    setBookings((list) => list.map((b) => (b.id === cancelled.id ? { ...b, ...cancelled } : b)));
    setToCancel(null);
    show('Booking cancelled.');
  }

  const ticketWord = (n) => `${n} ${n === 1 ? 'ticket' : 'tickets'}`;

  return (
    <>
      <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">My bookings</h1>
      <p className="mt-1 text-ink-soft">Every ticket you’ve booked, newest first.</p>

      <section className="mt-8" aria-busy={status === 'loading'}>
        {status === 'loading' && <p className="py-16 text-center text-ink-soft">Loading your bookings…</p>}

        {status === 'error' && (
          <div className="rounded-xl bg-ticket p-8 text-center">
            <p role="alert" className="text-signal-dark">
              {loadError}
            </p>
            <button
              type="button"
              className="btn-quiet mt-4"
              onClick={() => {
                setStatus('loading');
                load();
              }}
            >
              Try again
            </button>
          </div>
        )}

        {status === 'ready' && bookings.length === 0 && (
          <div className="rounded-xl border-2 border-dashed border-line p-10 text-center">
            <p className="font-display text-2xl font-bold">You haven’t booked anything yet.</p>
            <Link to="/" className="btn-primary mt-5">
              Browse events
            </Link>
          </div>
        )}

        {status === 'ready' && bookings.length > 0 && (
          <ul className="space-y-4">
            {bookings.map((booking) => (
              <li key={booking.id}>
                <BookingStub booking={booking} onCancel={setToCancel} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {toCancel && (
        <ConfirmDialog
          title="Cancel this booking?"
          message={`Your ${ticketWord(toCancel.tickets)} for ${toCancel.event.name} go back on sale and the booking can’t be restored.`}
          confirmLabel="Cancel booking"
          cancelLabel="Keep booking"
          onConfirm={handleCancel}
          onClose={() => setToCancel(null)}
        />
      )}

      <Notice notice={notice} onDismiss={dismiss} />
    </>
  );
}
