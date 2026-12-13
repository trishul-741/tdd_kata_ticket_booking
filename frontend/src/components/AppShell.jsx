import { NavLink, Outlet } from 'react-router-dom';
import Logo from './Logo';
import { useAuth } from '../context/AuthContext';

const navClass = ({ isActive }) =>
  `rounded-md px-3 py-1.5 text-sm font-semibold transition-colors ${
    isActive ? 'bg-white/15 text-white' : 'text-white/75 hover:text-white'
  }`;

/** Top bar + page container shared by every signed-in page. */
export default function AppShell() {
  const { user, isAdmin, signOut } = useAuth();

  return (
    <div className="min-h-screen">
      <header className="bg-ink text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
          <Logo inverted />
          <nav className="flex gap-1" aria-label="Main">
            <NavLink to="/" end className={navClass}>
              Events
            </NavLink>
            <NavLink to="/bookings" className={navClass}>
              My bookings
            </NavLink>
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className="hidden text-white/75 sm:inline">
              {user.name}
              {isAdmin && <span className="ml-2 rounded bg-signal px-1.5 py-0.5 text-xs font-semibold text-white">Admin</span>}
            </span>
            <button type="button" onClick={signOut} className="font-semibold text-white/75 hover:text-white">
              Log out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <Outlet />
      </main>
    </div>
  );
}
