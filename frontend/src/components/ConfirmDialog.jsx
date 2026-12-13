import { useState } from 'react';
import Modal from './Modal';

/** Asks before a destructive action; shows the server's reason if it fails. */
export default function ConfirmDialog({ title, message, confirmLabel, cancelLabel = 'Go back', onConfirm, onClose }) {
  const [error, setError] = useState('');
  const [working, setWorking] = useState(false);

  async function handleConfirm() {
    setError('');
    setWorking(true);
    try {
      await onConfirm();
    } catch (err) {
      setError(err.message);
      setWorking(false);
    }
  }

  return (
    <Modal title={title} onClose={onClose}>
      <p className="text-ink-soft">{message}</p>
      {error && (
        <p role="alert" className="mt-4 rounded-md bg-signal/10 px-3 py-2 text-sm text-signal-dark">
          {error}
        </p>
      )}
      <div className="mt-6 flex justify-end gap-3">
        <button type="button" className="btn-quiet" onClick={onClose}>
          {cancelLabel}
        </button>
        <button type="button" className="btn-primary" onClick={handleConfirm} disabled={working}>
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
