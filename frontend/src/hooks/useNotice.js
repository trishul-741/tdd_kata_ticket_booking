import { useCallback, useState } from 'react';

/** State for a single short-lived confirmation message (see <Notice>). */
export function useNotice() {
  const [notice, setNotice] = useState(null);
  const show = useCallback((message, action) => setNotice({ message, action, key: Date.now() }), []);
  const dismiss = useCallback(() => setNotice(null), []);
  return { notice, show, dismiss };
}
