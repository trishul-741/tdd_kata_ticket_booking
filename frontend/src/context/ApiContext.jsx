/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useMemo } from 'react';
import { createApiClient } from '../api/client';
import { useAuth } from './AuthContext';

export const ApiContext = createContext(null);

/**
 * Provides one API client that always sends the current token and signs the
 * user out when the server says the session is no longer valid.
 */
export function ApiProvider({ children }) {
  const { token, signOut } = useAuth();

  // Rebuilt only when the session changes (log in / log out).
  const api = useMemo(
    () =>
      createApiClient({
        baseUrl: import.meta.env.VITE_API_URL || '',
        getToken: () => token,
        onUnauthorized: signOut,
      }),
    [token, signOut],
  );

  return <ApiContext.Provider value={api}>{children}</ApiContext.Provider>;
}

export function useApi() {
  const api = useContext(ApiContext);
  if (!api) throw new Error('useApi must be used inside <ApiProvider>');
  return api;
}
