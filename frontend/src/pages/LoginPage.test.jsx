import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import LoginPage from './LoginPage';
import { AuthProvider } from '../context/AuthContext';
import { ApiContext } from '../context/ApiContext';
import { ApiError } from '../api/client';

function renderLogin(api) {
  render(
    <AuthProvider>
      <ApiContext.Provider value={api}>
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/" element={<p>Events home</p>} />
          </Routes>
        </MemoryRouter>
      </ApiContext.Provider>
    </AuthProvider>,
  );
}

describe('LoginPage', () => {
  it('signs in and goes to the events page', async () => {
    const session = { token: 't', user: { id: 1, name: 'Asha', email: 'a@x.io', role: 'user' } };
    const api = { login: vi.fn().mockResolvedValue(session) };
    renderLogin(api);

    await userEvent.type(screen.getByLabelText('Email'), 'a@x.io');
    await userEvent.type(screen.getByLabelText('Password'), 'secret123');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(api.login).toHaveBeenCalledWith({ email: 'a@x.io', password: 'secret123' });
    expect(await screen.findByText('Events home')).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('seatline.session'))).toEqual(session);
  });

  it('shows the error when credentials are wrong', async () => {
    const api = { login: vi.fn().mockRejectedValue(new ApiError('Invalid email or password', 401)) };
    renderLogin(api);

    await userEvent.type(screen.getByLabelText('Email'), 'a@x.io');
    await userEvent.type(screen.getByLabelText('Password'), 'nope');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
  });

  it('links to registration', () => {
    renderLogin({ login: vi.fn() });
    expect(screen.getByRole('link', { name: 'Create an account' })).toHaveAttribute('href', '/register');
  });
});
