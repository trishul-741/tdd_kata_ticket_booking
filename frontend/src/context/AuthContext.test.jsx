import { render, screen, act } from '@testing-library/react';
import { AuthProvider, useAuth } from './AuthContext';

let auth;
function Probe() {
  auth = useAuth();
  return <p>{auth.user ? `${auth.user.name} (${auth.user.role})` : 'signed out'}</p>;
}

const session = { token: 'jwt-123', user: { id: 1, name: 'Asha', email: 'a@x.io', role: 'admin' } };

describe('AuthContext', () => {
  it('starts signed out', () => {
    render(<AuthProvider><Probe /></AuthProvider>);
    expect(screen.getByText('signed out')).toBeInTheDocument();
    expect(auth.isAdmin).toBe(false);
  });

  it('stores the session on sign in and exposes admin status', () => {
    render(<AuthProvider><Probe /></AuthProvider>);
    act(() => auth.signIn(session));

    expect(screen.getByText('Asha (admin)')).toBeInTheDocument();
    expect(auth.isAdmin).toBe(true);
    expect(auth.token).toBe('jwt-123');
    expect(JSON.parse(localStorage.getItem('seatline.session'))).toEqual(session);
  });

  it('restores a saved session after a reload', () => {
    localStorage.setItem('seatline.session', JSON.stringify(session));
    render(<AuthProvider><Probe /></AuthProvider>);
    expect(screen.getByText('Asha (admin)')).toBeInTheDocument();
  });

  it('clears everything on sign out', () => {
    localStorage.setItem('seatline.session', JSON.stringify(session));
    render(<AuthProvider><Probe /></AuthProvider>);
    act(() => auth.signOut());

    expect(screen.getByText('signed out')).toBeInTheDocument();
    expect(localStorage.getItem('seatline.session')).toBeNull();
  });

  it('ignores a corrupted saved session', () => {
    localStorage.setItem('seatline.session', '{not json');
    render(<AuthProvider><Probe /></AuthProvider>);
    expect(screen.getByText('signed out')).toBeInTheDocument();
  });
});
