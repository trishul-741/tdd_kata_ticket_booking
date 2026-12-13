import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MyBookingsPage from './MyBookingsPage';
import { renderWithProviders } from '../test/renderWithProviders';
import { ApiError } from '../api/client';

const event = { id: 4, name: 'Neon Nights', venue: 'Arena', category: 'concert', dateTime: '2030-01-20T13:30:00Z', ticketPrice: 1000 };
const confirmed = { id: 12, tickets: 2, totalPrice: 2000, status: 'confirmed', bookedAt: '2029-12-01T10:00:00Z', canCancel: true, event };

describe('MyBookingsPage', () => {
  it('lists the user’s bookings', async () => {
    const api = { myBookings: vi.fn().mockResolvedValue([confirmed]) };
    renderWithProviders(<MyBookingsPage />, { api, path: '/bookings' });

    expect(await screen.findByRole('heading', { name: 'Neon Nights' })).toBeInTheDocument();
    expect(screen.getByText('2 tickets')).toBeInTheDocument();
  });

  it('invites the user to browse events when there are no bookings', async () => {
    renderWithProviders(<MyBookingsPage />, { api: { myBookings: vi.fn().mockResolvedValue([]) }, path: '/bookings' });

    expect(await screen.findByText('You haven’t booked anything yet.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse events' })).toHaveAttribute('href', '/');
  });

  it('cancels a booking after confirmation', async () => {
    const api = {
      myBookings: vi.fn().mockResolvedValue([confirmed]),
      cancelBooking: vi.fn().mockResolvedValue({ ...confirmed, status: 'cancelled', canCancel: false }),
    };
    renderWithProviders(<MyBookingsPage />, { api, path: '/bookings' });
    await screen.findByRole('heading', { name: 'Neon Nights' });

    await userEvent.click(screen.getByRole('button', { name: 'Cancel booking' }));
    const dialog = screen.getByRole('dialog', { name: 'Cancel this booking?' });
    expect(dialog).toHaveTextContent('Your 2 tickets for Neon Nights go back on sale');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel booking' }));

    expect(api.cancelBooking).toHaveBeenCalledWith(12);
    expect(await screen.findByRole('status')).toHaveTextContent('Booking cancelled.');
    expect(screen.getByText('Cancelled')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument();
  });

  it('keeps the booking and shows why when cancelling fails', async () => {
    const api = {
      myBookings: vi.fn().mockResolvedValue([confirmed]),
      cancelBooking: vi.fn().mockRejectedValue(new ApiError('Bookings cannot be cancelled after the event has started', 400)),
    };
    renderWithProviders(<MyBookingsPage />, { api, path: '/bookings' });
    await screen.findByRole('heading', { name: 'Neon Nights' });

    await userEvent.click(screen.getByRole('button', { name: 'Cancel booking' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel booking' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Bookings cannot be cancelled after the event has started');
  });
});
