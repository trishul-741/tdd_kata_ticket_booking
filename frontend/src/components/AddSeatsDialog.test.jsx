import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AddSeatsDialog from './AddSeatsDialog';

const event = { id: 2, name: 'Derby Final', seatsAvailable: 30 };

describe('AddSeatsDialog', () => {
  it('adds the requested number of seats', async () => {
    const onSubmit = vi.fn().mockResolvedValue({});
    render(<AddSeatsDialog event={event} onSubmit={onSubmit} onClose={vi.fn()} />);

    expect(screen.getByText('30 seats available now')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Seats to add'), '50');
    await userEvent.click(screen.getByRole('button', { name: 'Add seats' }));

    expect(onSubmit).toHaveBeenCalledWith(50);
  });

  it('rejects anything that is not a whole number of at least 1', async () => {
    const onSubmit = vi.fn();
    render(<AddSeatsDialog event={event} onSubmit={onSubmit} onClose={vi.fn()} />);

    await userEvent.type(screen.getByLabelText('Seats to add'), '0');
    await userEvent.click(screen.getByRole('button', { name: 'Add seats' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Enter a whole number of at least 1');
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
