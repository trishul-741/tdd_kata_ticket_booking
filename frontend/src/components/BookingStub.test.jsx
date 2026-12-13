import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BookingStub from './BookingStub';

const booking = {
  id: 12,
  tickets: 2,
  totalPrice: 2998,
  status: 'confirmed',
  bookedAt: '2027-01-02T10:00:00Z',
  canCancel: true,
  event: {
    id: 4,
    name: 'Neon Nights Live',
    venue: 'Riverside Arena',
    category: 'concert',
    dateTime: '2027-01-20T13:30:00Z',
    ticketPrice: 1499,
  },
};

describe('BookingStub', () => {
  it('shows what was booked and what it cost', () => {
    render(<BookingStub booking={booking} onCancel={vi.fn()} />);
    expect(screen.getByRole('heading', { name: 'Neon Nights Live' })).toBeInTheDocument();
    expect(screen.getByText('2 tickets')).toBeInTheDocument();
    expect(screen.getByText('₹2,998')).toBeInTheDocument();
    expect(screen.getByText('Confirmed')).toBeInTheDocument();
  });

  it('lets the user cancel a booking that can still be cancelled', async () => {
    const onCancel = vi.fn();
    render(<BookingStub booking={booking} onCancel={onCancel} />);
    await userEvent.click(screen.getByRole('button', { name: 'Cancel booking' }));
    expect(onCancel).toHaveBeenCalledWith(booking);
  });

  it('has no cancel button for a cancelled booking and marks it void', () => {
    render(<BookingStub booking={{ ...booking, status: 'cancelled', canCancel: false }} onCancel={vi.fn()} />);
    expect(screen.queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument();
    expect(screen.getByText('Cancelled')).toBeInTheDocument();
  });

  it('explains why a past booking cannot be cancelled', () => {
    render(<BookingStub booking={{ ...booking, canCancel: false }} onCancel={vi.fn()} />);
    expect(screen.queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument();
    expect(screen.getByText('Event has started')).toBeInTheDocument();
  });
});
