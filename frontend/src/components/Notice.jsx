import { useEffect } from 'react';

const VISIBLE_MS = 5000;

/** Confirmation that slides up from the bottom after an action succeeds. */
export default function Notice({ notice, onDismiss }) {
  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(onDismiss, VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [notice, onDismiss]);

  if (!notice) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
      <div
        key={notice.key}
        role="status"
        className="pointer-events-auto flex animate-[rise_200ms_ease-out] items-center gap-4 rounded-lg bg-ink px-4 py-3 text-sm text-white shadow-xl"
      >
        <span>{notice.message}</span>
        {notice.action}
      </div>
    </div>
  );
}
