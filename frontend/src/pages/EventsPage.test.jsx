import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import EventsPage from './EventsPage';
import { renderWithProviders, adminUser } from '../test/renderWithProviders';

const future = (days) => new Date(Date.now() + days * 86400000).toISOString();

const events = [
  { id: 1, code: 'NEON', name: 'Neon Nights', venue: 'Arena', category: 'concert', dateTime: future(3), ticketPrice: 1000, seatsAvailable: 5 },
  { id: 2, code: 'DERBY', name: 'Derby Final', venue: 'Stadium', category: 'sports', dateTime: future(9), ticketPrice: 500, seatsAvailable: 0 },
];

const fakeApi = (overrides = {}) => ({
  listEvents: vi.fn().mockResolvedValue(events),
  searchEvents: vi.fn().mockResolvedValue([events[1]]),
  bookTickets: vi.fn(),
  createEvent: vi.fn(),
  updateEvent: vi.fn(),
  deleteEvent: vi.fn().mockResolvedValue(null),
  addSeats: vi.fn(),
  ...overrides,
});

const ticketFor = (name) => screen.getByRole('heading', { name }).closest('article');

describe('EventsPage', () => {
  it('lists upcoming events with their count', async () => {
    renderWithProviders(<EventsPage />, { api: fakeApi() });

    expect(await screen.findByRole('heading', { name: 'Neon Nights' })).toBeInTheDocument();
    expect(screen.getByText('2 upcoming events')).toBeInTheDocument();
    expect(within(ticketFor('Derby Final')).getByRole('button', { name: 'Sold out' })).toBeDisabled();
  });

  it('shows a retry option when events fail to load', async () => {
    const api = fakeApi({ listEvents: vi.fn().mockRejectedValueOnce(new Error('Server down')).mockResolvedValue(events) });
    renderWithProviders(<EventsPage />, { api });

    expect(await screen.findByRole('alert')).toHaveTextContent('Server down');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { name: 'Neon Nights' })).toBeInTheDocument();
  });

  it('searches with the chosen filters', async () => {
    const api = fakeApi();
    renderWithProviders(<EventsPage />, { api });
    await screen.findByRole('heading', { name: 'Neon Nights' });

    await userEvent.selectOptions(screen.getByLabelText('Category'), 'sports');
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));

    expect(api.searchEvents).toHaveBeenCalledWith({ category: 'sports' });
    expect(await screen.findByText('1 matching event')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Neon Nights' })).not.toBeInTheDocument();
  });

  it('books tickets and updates the seats left', async () => {
    const api = fakeApi({
      bookTickets: vi.fn().mockResolvedValue({ id: 50, tickets: 2, event: { ...events[0], seatsAvailable: 3 } }),
    });
    renderWithProviders(<EventsPage />, { api });
    await screen.findByRole('heading', { name: 'Neon Nights' });

    await userEvent.click(within(ticketFor('Neon Nights')).getByRole('button', { name: 'Book' }));
    const dialog = screen.getByRole('dialog', { name: 'Book Neon Nights' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add a ticket' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Book 2 tickets' }));

    expect(api.bookTickets).toHaveBeenCalledWith(1, 2);
    expect(await screen.findByRole('status')).toHaveTextContent('Booked 2 tickets for Neon Nights.');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(within(ticketFor('Neon Nights')).getByText('3 seats left')).toBeInTheDocument();
  });

  it('hides admin tools from regular users', async () => {
    renderWithProviders(<EventsPage />, { api: fakeApi() });
    await screen.findByRole('heading', { name: 'Neon Nights' });
    expect(screen.queryByRole('button', { name: 'Add event' })).not.toBeInTheDocument();
  });

  describe('as an admin', () => {
    it('adds an event', async () => {
      const created = { ...events[0], id: 3, code: 'NEW', name: 'New Show' };
      const api = fakeApi({ createEvent: vi.fn().mockResolvedValue(created) });
      api.listEvents.mockResolvedValueOnce(events).mockResolvedValueOnce([...events, created]);
      renderWithProviders(<EventsPage />, { api, user: adminUser });
      await screen.findByRole('heading', { name: 'Neon Nights' });

      await userEvent.click(screen.getByRole('button', { name: 'Add event' }));
      const dialog = screen.getByRole('dialog', { name: 'Add event' });
      await userEvent.type(within(dialog).getByLabelText('Event code'), 'NEW');
      await userEvent.type(within(dialog).getByLabelText('Name'), 'New Show');
      await userEvent.type(within(dialog).getByLabelText('Venue'), 'Hall');
      await userEvent.type(within(dialog).getByLabelText('Date and time'), '2030-01-01T18:00');
      await userEvent.type(within(dialog).getByLabelText('Ticket price (₹)'), '100');
      await userEvent.type(within(dialog).getByLabelText('Seats available'), '10');
      await userEvent.click(within(dialog).getByRole('button', { name: 'Add event' }));

      expect(api.createEvent).toHaveBeenCalled();
      expect(await screen.findByRole('status')).toHaveTextContent('Added New Show.');
      expect(await screen.findByRole('heading', { name: 'New Show' })).toBeInTheDocument();
    });

    it('adds seats to an event', async () => {
      const api = fakeApi({ addSeats: vi.fn().mockResolvedValue({ ...events[1], seatsAvailable: 40 }) });
      renderWithProviders(<EventsPage />, { api, user: adminUser });
      await screen.findByRole('heading', { name: 'Derby Final' });

      await userEvent.click(screen.getByRole('button', { name: 'Add seats to Derby Final' }));
      await userEvent.type(screen.getByLabelText('Seats to add'), '40');
      await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Add seats' }));

      expect(api.addSeats).toHaveBeenCalledWith(2, 40);
      expect(await within(ticketFor('Derby Final')).findByRole('button', { name: 'Book' })).toBeEnabled();
    });

    it('deletes an event after confirmation', async () => {
      const api = fakeApi();
      renderWithProviders(<EventsPage />, { api, user: adminUser });
      await screen.findByRole('heading', { name: 'Neon Nights' });

      await userEvent.click(screen.getByRole('button', { name: 'Delete Neon Nights' }));
      const dialog = screen.getByRole('dialog', { name: 'Delete Neon Nights?' });
      await userEvent.click(within(dialog).getByRole('button', { name: 'Delete event' }));

      expect(api.deleteEvent).toHaveBeenCalledWith(1);
      expect(await screen.findByRole('status')).toHaveTextContent('Deleted Neon Nights.');
      expect(screen.queryByRole('heading', { name: 'Neon Nights' })).not.toBeInTheDocument();
    });
  });
});
