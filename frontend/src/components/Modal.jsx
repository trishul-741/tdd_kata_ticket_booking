import { useEffect, useId, useRef } from 'react';

/**
 * Accessible modal dialog: labelled by its title, closes on Escape or a
 * backdrop click, and moves focus inside when it opens.
 */
export default function Modal({ title, onClose, children, width = 'max-w-md' }) {
  const titleId = useId();
  const panelRef = useRef(null);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    const firstField = panelRef.current?.querySelector('input, select, button:not([data-close])');
    firstField?.focus();
  }, []);

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-ink/50 p-4 sm:items-center"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`w-full ${width} max-h-[90vh] overflow-y-auto rounded-xl bg-ticket p-6 shadow-2xl`}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <h2 id={titleId} className="font-display text-2xl font-bold leading-tight">
            {title}
          </h2>
          <button
            type="button"
            data-close
            onClick={onClose}
            className="-mr-2 -mt-1 rounded-md p-2 text-ink-soft hover:text-ink"
            aria-label="Close"
          >
            <svg viewBox="0 0 20 20" className="size-5" aria-hidden="true">
              <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
