/**
 * Display data per event category. Class names are written out in full so
 * Tailwind can find them when it scans the source.
 */
export const CATEGORY_STYLES = {
  concert: { label: 'Concert', stub: 'bg-concert', text: 'text-concert' },
  conference: { label: 'Conference', stub: 'bg-conference', text: 'text-conference' },
  sports: { label: 'Sports', stub: 'bg-sports', text: 'text-sports' },
  theatre: { label: 'Theatre', stub: 'bg-theatre', text: 'text-theatre' },
};

const FALLBACK = { label: 'Event', stub: 'bg-ink', text: 'text-ink' };

export const categoryStyle = (category) => CATEGORY_STYLES[category] || FALLBACK;
