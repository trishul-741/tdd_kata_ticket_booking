import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ApiContext } from '../context/ApiContext';

export const regularUser = { id: 1, name: 'Asha Rao', email: 'asha@x.io', role: 'user' };
export const adminUser = { id: 2, name: 'Admin', email: 'admin@x.io', role: 'admin' };

/**
 * Renders `element` at `path` with a signed-in user (or none), a fake API
 * and a few stand-in routes to assert redirects against.
 */
export function renderWithProviders(element, { api = {}, user = regularUser, path = '/', route = path } = {}) {
  if (user) localStorage.setItem('seatline.session', JSON.stringify({ token: 'test-token', user }));

  return render(
    <AuthProvider>
      <ApiContext.Provider value={api}>
        <MemoryRouter initialEntries={[route]}>
          <Routes>
            <Route path={path} element={element} />
            <Route path="/login" element={<p>Login screen</p>} />
            <Route path="/bookings" element={<p>Bookings screen</p>} />
            <Route path="*" element={<p>Other screen</p>} />
          </Routes>
        </MemoryRouter>
      </ApiContext.Provider>
    </AuthProvider>,
  );
}
