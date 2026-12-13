/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useMemo, useRef } from 'react';
import { createApiClient } from '../api/client';
import { useAuth } from './AuthContext';

export const ApiContext = createContext(null);

/**
 * Provides one API client that always sends the current token and signs the
 * user out when the server says the session is no longer valid.
 */
export function ApiProvider({ children }) {
  const { token, signOut } = useAuth();
  const tokenRef = useRef(token);
  tokenRef.current = token;

  const api = useMemo(
    () =>
      createApiClient({
        baseUrl: import.meta.env.VITE_API_URL || '',
        getToken: () => tokenRef.current,
        onUnauthorized: signOut,
      }),
    [signOut],
  );

  return <ApiContext.Provider value={api}>{children}</ApiContext.Provider>;
}

export function useApi() {
  const api = useContext(ApiContext);
  if (!api) throw new Error('useApi must be used inside <ApiProvider>');
  return api;
}
