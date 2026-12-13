import { useId } from 'react';

/**
 * Label + control + error message, wired together for screen readers.
 * Pass `as="select"` (with <option> children) for a select box.
 */
export default function Field({ label, error, hint, as: Control = 'input', className = '', children, ...controlProps }) {
  const id = useId();
  const messageId = `${id}-message`;
  const message = error || hint;

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">
        {label}
      </label>
      <Control
        id={id}
        className="field"
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={message ? messageId : undefined}
        {...controlProps}
      >
        {children}
      </Control>
      {message && (
        <p id={messageId} className={`mt-1 text-xs ${error ? 'text-signal-dark' : 'text-ink-soft'}`}>
          {message}
        </p>
      )}
    </div>
  );
}
