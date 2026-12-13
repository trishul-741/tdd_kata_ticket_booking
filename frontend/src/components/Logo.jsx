import { Link } from 'react-router-dom';

/** Seatline wordmark with its ticket glyph. */
export default function Logo({ inverted = false }) {
  return (
    <Link to="/" className={`inline-flex items-center gap-2 ${inverted ? 'text-white' : 'text-ink'}`}>
      <svg viewBox="0 0 32 32" className="size-7" aria-hidden="true">
        <path
          fill="var(--color-signal)"
          d="M4 8a2 2 0 0 1 2-2h20a2 2 0 0 1 2 2v4a4 4 0 0 0 0 8v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-4a4 4 0 0 0 0-8z"
        />
        <path stroke="#fff" strokeWidth="1.5" strokeDasharray="2 2" d="M12 7v18" />
      </svg>
      <span className="font-display text-xl font-extrabold tracking-tight">Seatline</span>
    </Link>
  );
}
