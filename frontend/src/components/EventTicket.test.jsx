import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import EventTicket from './EventTicket';

const NOW = new Date('2027-01-10T12:00:00Z');
const baseEvent = {
  id: 4,
  code: 'NEON-NIGHTS',
  name: 'Neon Nights Live',
  venue: 'Riverside Arena, Mumbai',
  category: 'concert',
  dateTime: '2027-01-20T13:30:00Z',
  ticketPrice: 1499,
  seatsAvailable: 250,
};

const renderTicket = (props = {}) =>
  render(<EventTicket event={baseEvent} onBook={vi.fn()} now={NOW} {...props} />);

describe('EventTicket', () => {
  it('shows the event details', () => {
    renderTicket();
    expect(screen.getByRole('heading', { name: 'Neon Nights Live' })).toBeInTheDocument();
    expect(screen.getByText('Riverside Arena, Mumbai')).toBeInTheDocument();
    expect(screen.getByText('₹1,499')).toBeInTheDocument();
    expect(screen.getByText('250 seats left')).toBeInTheDocument();
    expect(screen.getByText('Concert')).toBeInTheDocument();
  });

  it('calls onBook with the event when Book is pressed', async () => {
    const onBook = vi.fn();
    renderTicket({ onBook });
    await userEvent.click(screen.getByRole('button', { name: 'Book' }));
    expect(onBook).toHaveBeenCalledWith(baseEvent);
  });

  it('disables booking when the event is sold out', () => {
    renderTicket({ event: { ...baseEvent, seatsAvailable: 0 } });
    expect(screen.getByRole('button', { name: 'Sold out' })).toBeDisabled();
  });

  it('disables booking when the event has already started', () => {
    renderTicket({ event: { ...baseEvent, dateTime: '2027-01-09T10:00:00Z' } });
    expect(screen.getByRole('button', { name: 'Already started' })).toBeDisabled();
  });

  it('uses singular wording for the last seat', () => {
    renderTicket({ event: { ...baseEvent, seatsAvailable: 1 } });
    expect(screen.getByText('1 seat left')).toBeInTheDocument();
  });

  it('hides admin actions from regular users', () => {
    renderTicket();
    expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument();
  });

  it('offers edit, add seats and delete to admins', async () => {
    const onEdit = vi.fn();
    const onAddSeats = vi.fn();
    const onDelete = vi.fn();
    renderTicket({ isAdmin: true, onEdit, onAddSeats, onDelete });

    await userEvent.click(screen.getByRole('button', { name: 'Edit Neon Nights Live' }));
    await userEvent.click(screen.getByRole('button', { name: 'Add seats to Neon Nights Live' }));
    await userEvent.click(screen.getByRole('button', { name: 'Delete Neon Nights Live' }));

    expect(onEdit).toHaveBeenCalledWith(baseEvent);
    expect(onAddSeats).toHaveBeenCalledWith(baseEvent);
    expect(onDelete).toHaveBeenCalledWith(baseEvent);
  });
});
