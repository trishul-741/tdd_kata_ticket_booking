import { screen } from '@testing-library/react';
import RequireAuth from './RequireAuth';
import { renderWithProviders, adminUser } from '../test/renderWithProviders';

describe('RequireAuth', () => {
  it('sends visitors who are not logged in to the login page', () => {
    renderWithProviders(<RequireAuth><p>Secret</p></RequireAuth>, { user: null });
    expect(screen.getByText('Login screen')).toBeInTheDocument();
  });

  it('shows the page to logged-in users', () => {
    renderWithProviders(<RequireAuth><p>Secret</p></RequireAuth>);
    expect(screen.getByText('Secret')).toBeInTheDocument();
  });

  it('keeps admin-only pages from regular users', () => {
    renderWithProviders(<RequireAuth admin><p>Admin area</p></RequireAuth>, { path: '/admin' });
    expect(screen.queryByText('Admin area')).not.toBeInTheDocument();
    expect(screen.getByText('Other screen')).toBeInTheDocument();
  });

  it('lets admins into admin-only pages', () => {
    renderWithProviders(<RequireAuth admin><p>Admin area</p></RequireAuth>, { user: adminUser, path: '/admin' });
    expect(screen.getByText('Admin area')).toBeInTheDocument();
  });
});
