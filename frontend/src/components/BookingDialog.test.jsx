import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BookingDialog from './BookingDialog';

const event = {
  id: 4,
  name: 'T20 Showdown',
  venue: 'Eden Gardens',
  category: 'sports',
  dateTime: '2030-01-20T13:30:00Z',
  ticketPrice: 1500,
  seatsAvailable: 3,
};

const setup = (props = {}) => {
  const onConfirm = props.onConfirm || vi.fn().mockResolvedValue({});
  const onClose = vi.fn();
  render(<BookingDialog event={event} onConfirm={onConfirm} onClose={onClose} {...props} />);
  return { onConfirm, onClose };
};

describe('BookingDialog', () => {
  it('starts at one ticket with its total', () => {
    setup();
    expect(screen.getByRole('dialog', { name: 'Book T20 Showdown' })).toBeInTheDocument();
    expect(screen.getByLabelText('Tickets')).toHaveValue('1');
    expect(screen.getByText('₹1,500')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Book 1 ticket' })).toBeEnabled();
  });

  it('updates the total as tickets are added, up to the seats available', async () => {
    setup();
    const more = screen.getByRole('button', { name: 'Add a ticket' });
    await userEvent.click(more);
    await userEvent.click(more);

    expect(screen.getByLabelText('Tickets')).toHaveValue('3');
    expect(screen.getByText('₹4,500')).toBeInTheDocument();
    expect(more).toBeDisabled();
  });

  it('never goes below one ticket', () => {
    setup();
    expect(screen.getByRole('button', { name: 'Remove a ticket' })).toBeDisabled();
  });

  it('confirms with the chosen ticket count', async () => {
    const { onConfirm } = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Add a ticket' }));
    await userEvent.click(screen.getByRole('button', { name: 'Book 2 tickets' }));
    expect(onConfirm).toHaveBeenCalledWith(2);
  });

  it('shows the server error and stays open when booking fails', async () => {
    const onConfirm = vi.fn().mockRejectedValue(new Error('Only 1 seats are available for this event'));
    const { onClose } = setup({ onConfirm });

    await userEvent.click(screen.getByRole('button', { name: 'Book 1 ticket' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Only 1 seats are available for this event');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('closes on Escape', async () => {
    const { onClose } = setup();
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });
});
