import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import EventTicket from '../components/EventTicket';
import SearchFilters from '../components/SearchFilters';
import BookingDialog from '../components/BookingDialog';
import EventFormDialog from '../components/EventFormDialog';
import AddSeatsDialog from '../components/AddSeatsDialog';
import ConfirmDialog from '../components/ConfirmDialog';
import Notice from '../components/Notice';
import { useNotice } from '../hooks/useNotice';
import { useApi } from '../context/ApiContext';
import { useAuth } from '../context/AuthContext';

const countLabel = (count, filtered) =>
  `${count} ${filtered ? 'matching' : 'upcoming'} ${count === 1 ? 'event' : 'events'}`;

/** Home page: browse, search and book upcoming events; admins also manage them here. */
export default function EventsPage() {
  const api = useApi();
  const { isAdmin } = useAuth();
  const { notice, show, dismiss } = useNotice();

  const [events, setEvents] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [loadError, setLoadError] = useState('');
  const [filters, setFilters] = useState({});
  const [dialog, setDialog] = useState(null); // { type: 'book' | 'create' | 'edit' | 'seats' | 'delete', event }
  const requestId = useRef(0);

  const filtered = Object.keys(filters).length > 0;

  const load = useCallback(
    async (activeFilters) => {
      const id = ++requestId.current; // ignore answers to superseded searches
      try {
        const hasFilters = Object.keys(activeFilters).length > 0;
        const result = hasFilters ? await api.searchEvents(activeFilters) : await api.listEvents();
        if (id !== requestId.current) return;
        setEvents(result);
        setStatus('ready');
      } catch (err) {
        if (id !== requestId.current) return;
        setLoadError(err.message);
        setStatus('error');
      }
    },
    [api],
  );

  useEffect(() => {
    load(filters);
  }, [load, filters]);

  function search(nextFilters) {
    setStatus('loading');
    setFilters(nextFilters);
  }

  function retry() {
    setStatus('loading');
    load(filters);
  }

  const closeDialog = () => setDialog(null);
  const replaceEvent = (updated) => setEvents((list) => list.map((e) => (e.id === updated.id ? updated : e)));

  async function handleBook(tickets) {
    const booking = await api.bookTickets(dialog.event.id, tickets);
    replaceEvent(booking.event);
    closeDialog();
    show(
      `Booked ${tickets} ${tickets === 1 ? 'ticket' : 'tickets'} for ${booking.event.name}.`,
      <Link to="/bookings" className="font-semibold text-white underline underline-offset-4">
        View my bookings
      </Link>,
    );
  }

  async function handleCreate(payload) {
    const created = await api.createEvent(payload);
    closeDialog();
    show(`Added ${created.name}.`);
    await load(filters);
  }

  async function handleUpdate(payload) {
    const updated = await api.updateEvent(dialog.event.id, payload);
    replaceEvent(updated);
    closeDialog();
    show(`Saved changes to ${updated.name}.`);
  }

  async function handleAddSeats(seats) {
    const updated = await api.addSeats(dialog.event.id, seats);
    replaceEvent(updated);
    closeDialog();
    show(`Added ${seats} seats to ${updated.name}.`);
  }

  async function handleDelete() {
    const { event } = dialog;
    await api.deleteEvent(event.id);
    setEvents((list) => list.filter((e) => e.id !== event.id));
    closeDialog();
    show(`Deleted ${event.name}.`);
  }

  const open = (type) => (event) => setDialog({ type, event });

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">What’s on</h1>
          <p className="mt-1 text-ink-soft">
            {status === 'ready' ? countLabel(events.length, filtered) : 'Concerts, conferences, sports and theatre'}
          </p>
        </div>
        {isAdmin && (
          <button type="button" className="btn-primary" onClick={() => setDialog({ type: 'create' })}>
            Add event
          </button>
        )}
      </div>

      <div className="mt-6">
        <SearchFilters onSearch={search} />
      </div>

      <section className="mt-8" aria-busy={status === 'loading'}>
        {status === 'loading' && <p className="py-16 text-center text-ink-soft">Loading events…</p>}

        {status === 'error' && (
          <div className="rounded-xl bg-ticket p-8 text-center">
            <p role="alert" className="text-signal-dark">
              {loadError}
            </p>
            <button type="button" className="btn-quiet mt-4" onClick={retry}>
              Try again
            </button>
          </div>
        )}

        {status === 'ready' && events.length === 0 && (
          <div className="rounded-xl border-2 border-dashed border-line p-10 text-center">
            <p className="font-display text-2xl font-bold">
              {filtered ? 'No events match these filters' : 'Nothing scheduled yet'}
            </p>
            <p className="mt-2 text-ink-soft">
              {filtered ? 'Widen the dates or price range, or clear the filters.' : 'New events will appear here.'}
            </p>
          </div>
        )}

        {status === 'ready' && events.length > 0 && (
          <ul className="grid gap-5 lg:grid-cols-2">
            {events.map((event) => (
              <li key={event.id}>
                <EventTicket
                  event={event}
                  isAdmin={isAdmin}
                  onBook={open('book')}
                  onEdit={open('edit')}
                  onAddSeats={open('seats')}
                  onDelete={open('delete')}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      {dialog?.type === 'book' && <BookingDialog event={dialog.event} onConfirm={handleBook} onClose={closeDialog} />}
      {dialog?.type === 'create' && <EventFormDialog onSubmit={handleCreate} onClose={closeDialog} />}
      {dialog?.type === 'edit' && <EventFormDialog event={dialog.event} onSubmit={handleUpdate} onClose={closeDialog} />}
      {dialog?.type === 'seats' && <AddSeatsDialog event={dialog.event} onSubmit={handleAddSeats} onClose={closeDialog} />}
      {dialog?.type === 'delete' && (
        <ConfirmDialog
          title={`Delete ${dialog.event.name}?`}
          message="The event and all of its bookings will be removed. This can’t be undone."
          confirmLabel="Delete event"
          cancelLabel="Keep event"
          onConfirm={handleDelete}
          onClose={closeDialog}
        />
      )}

      <Notice notice={notice} onDismiss={dismiss} />
    </>
  );
}
