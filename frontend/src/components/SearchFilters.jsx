import { useState } from 'react';
import Field from './Field';
import { CATEGORIES } from '../lib/eventRules';
import { CATEGORY_STYLES } from '../lib/categories';
import { endOfDayIso, startOfDayIso } from '../lib/dates';

const EMPTY = { name: '', venue: '', category: '', from: '', to: '', minPrice: '', maxPrice: '' };

/** Converts the form state into API filters, dropping blanks. */
function toFilters(form) {
  const filters = {};
  for (const key of ['name', 'venue', 'category', 'minPrice', 'maxPrice']) {
    if (form[key].trim() !== '') filters[key] = form[key].trim();
  }
  if (form.from) filters.from = startOfDayIso(form.from);
  if (form.to) filters.to = endOfDayIso(form.to);
  return filters;
}

function rangeProblem(form) {
  if (form.minPrice !== '' && form.maxPrice !== '' && Number(form.maxPrice) < Number(form.minPrice)) {
    return 'Max price must be at least the min price';
  }
  if (form.from && form.to && form.to < form.from) {
    return 'The "To" date must be on or after the "From" date';
  }
  return '';
}

/** Search and filter bar for the events page. */
export default function SearchFilters({ onSearch }) {
  const [form, setForm] = useState(EMPTY);
  const [problem, setProblem] = useState('');
  // On small screens the date and price filters fold away until asked for.
  const [showMore, setShowMore] = useState(false);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  function handleSubmit(e) {
    e.preventDefault();
    const issue = rangeProblem(form);
    setProblem(issue);
    if (!issue) onSearch(toFilters(form));
  }

  function handleClear() {
    setForm(EMPTY);
    setProblem('');
    onSearch({});
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-xl bg-ticket p-4 shadow-[0_1px_0_var(--color-line)] sm:p-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field
          label="Event name"
          className="sm:col-span-2"
          type="search"
          placeholder="Try “jazz” or “summit”"
          value={form.name}
          onChange={set('name')}
        />
        <Field label="Venue" placeholder="City or venue" value={form.venue} onChange={set('venue')} />
        <Field label="Category" as="select" value={form.category} onChange={set('category')}>
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_STYLES[c].label}
            </option>
          ))}
        </Field>
        <div className={showMore ? 'contents' : 'hidden sm:contents'}>
          <Field label="From" type="date" value={form.from} onChange={set('from')} />
          <Field label="To" type="date" value={form.to} onChange={set('to')} />
          <Field label="Min price" type="number" min="0" inputMode="decimal" placeholder="₹" value={form.minPrice} onChange={set('minPrice')} />
          <Field label="Max price" type="number" min="0" inputMode="decimal" placeholder="₹" value={form.maxPrice} onChange={set('maxPrice')} />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
        {problem && (
          <p role="alert" className="mr-auto text-sm text-signal-dark">
            {problem}
          </p>
        )}
        <button
          type="button"
          className="mr-auto text-sm font-semibold underline underline-offset-4 sm:hidden"
          aria-expanded={showMore}
          onClick={() => setShowMore((v) => !v)}
        >
          {showMore ? 'Fewer filters' : 'Dates and prices'}
        </button>
        <button type="button" className="btn-quiet" onClick={handleClear}>
          Clear filters
        </button>
        <button type="submit" className="btn bg-ink text-white hover:bg-ink/85">
          Search
        </button>
      </div>
    </form>
  );
}
