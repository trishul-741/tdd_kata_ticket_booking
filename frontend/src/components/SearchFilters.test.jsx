import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SearchFilters from './SearchFilters';

describe('SearchFilters', () => {
  it('searches with every filter that was filled in', async () => {
    const onSearch = vi.fn();
    render(<SearchFilters onSearch={onSearch} />);

    await userEvent.type(screen.getByLabelText('Event name'), 'jazz');
    await userEvent.type(screen.getByLabelText('Venue'), 'pune');
    await userEvent.selectOptions(screen.getByLabelText('Category'), 'concert');
    await userEvent.type(screen.getByLabelText('From'), '2027-01-05');
    await userEvent.type(screen.getByLabelText('To'), '2027-01-31');
    await userEvent.type(screen.getByLabelText('Min price'), '100');
    await userEvent.type(screen.getByLabelText('Max price'), '2000');
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));

    const filters = onSearch.mock.calls.at(-1)[0];
    expect(filters).toMatchObject({
      name: 'jazz',
      venue: 'pune',
      category: 'concert',
      minPrice: '100',
      maxPrice: '2000',
    });
    // Dates cover whole local days.
    expect(new Date(filters.from)).toEqual(new Date(2027, 0, 5, 0, 0, 0, 0));
    expect(new Date(filters.to)).toEqual(new Date(2027, 0, 31, 23, 59, 59, 999));
  });

  it('clears all filters and searches again', async () => {
    const onSearch = vi.fn();
    render(<SearchFilters onSearch={onSearch} />);
    await userEvent.type(screen.getByLabelText('Event name'), 'jazz');

    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));

    expect(screen.getByLabelText('Event name')).toHaveValue('');
    expect(onSearch).toHaveBeenLastCalledWith({});
  });

  it('warns about an inverted price range instead of searching', async () => {
    const onSearch = vi.fn();
    render(<SearchFilters onSearch={onSearch} />);
    await userEvent.type(screen.getByLabelText('Min price'), '500');
    await userEvent.type(screen.getByLabelText('Max price'), '100');
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Max price must be at least the min price');
    expect(onSearch).not.toHaveBeenCalled();
  });
});
