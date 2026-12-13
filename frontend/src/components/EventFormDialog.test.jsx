import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import EventFormDialog from './EventFormDialog';
import { ApiError } from '../api/client';

const fill = async (label, value) => {
  const field = screen.getByLabelText(label);
  await userEvent.clear(field);
  await userEvent.type(field, value);
};

describe('EventFormDialog', () => {
  it('creates an event from the form values', async () => {
    const onSubmit = vi.fn().mockResolvedValue({});
    render(<EventFormDialog onSubmit={onSubmit} onClose={vi.fn()} />);

    expect(screen.getByRole('dialog', { name: 'Add event' })).toBeInTheDocument();
    await fill('Event code', 'ROCK-01');
    await fill('Name', 'Rock Night');
    await fill('Venue', 'Arena');
    await userEvent.selectOptions(screen.getByLabelText('Category'), 'sports');
    await fill('Date and time', '2030-05-01T19:30');
    await fill('Ticket price (₹)', '750');
    await fill('Seats available', '120');
    await userEvent.click(screen.getByRole('button', { name: 'Add event' }));

    expect(onSubmit).toHaveBeenCalledWith({
      code: 'ROCK-01',
      name: 'Rock Night',
      venue: 'Arena',
      category: 'sports',
      dateTime: new Date(2030, 4, 1, 19, 30).toISOString(),
      ticketPrice: 750,
      seatsAvailable: 120,
    });
  });

  it('pre-fills the form when editing and saves changes', async () => {
    const event = {
      id: 3,
      code: 'JAZZ-1',
      name: 'Jazz',
      venue: 'Club',
      category: 'concert',
      dateTime: new Date(2030, 0, 2, 20, 0).toISOString(),
      ticketPrice: 300,
      seatsAvailable: 40,
    };
    const onSubmit = vi.fn().mockResolvedValue({});
    render(<EventFormDialog event={event} onSubmit={onSubmit} onClose={vi.fn()} />);

    expect(screen.getByRole('dialog', { name: 'Edit event' })).toBeInTheDocument();
    expect(screen.getByLabelText('Date and time')).toHaveValue('2030-01-02T20:00');
    await fill('Name', 'Late Jazz');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ name: 'Late Jazz', code: 'JAZZ-1' }));
  });

  it('shows server errors next to the matching fields', async () => {
    const onSubmit = vi
      .fn()
      .mockRejectedValue(new ApiError('An event with code ROCK-01 already exists', 409));
    render(<EventFormDialog onSubmit={onSubmit} onClose={vi.fn()} />);
    await fill('Event code', 'ROCK-01');
    await fill('Name', 'Rock Night');
    await fill('Venue', 'Arena');
    await fill('Date and time', '2030-05-01T19:30');
    await fill('Ticket price (₹)', '750');
    await fill('Seats available', '120');
    await userEvent.click(screen.getByRole('button', { name: 'Add event' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('An event with code ROCK-01 already exists');
  });

  it('shows field-level validation details from the server', async () => {
    const onSubmit = vi
      .fn()
      .mockRejectedValue(new ApiError('Validation failed', 400, { venue: 'Venue is required' }));
    render(<EventFormDialog onSubmit={onSubmit} onClose={vi.fn()} />);
    await fill('Event code', 'X-1');
    await fill('Name', 'X');
    await fill('Venue', 'Y');
    await fill('Date and time', '2030-05-01T19:30');
    await fill('Ticket price (₹)', '1');
    await fill('Seats available', '1');
    await userEvent.click(screen.getByRole('button', { name: 'Add event' }));

    expect(await screen.findByText('Venue is required')).toBeInTheDocument();
    expect(screen.getByLabelText('Venue')).toHaveAttribute('aria-invalid', 'true');
  });
});
