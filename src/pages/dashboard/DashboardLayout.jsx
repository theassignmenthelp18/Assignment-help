import { Outlet } from 'react-router-dom';
import { Link, NavLink, Redirect } from '../../lib/navigation.jsx';
import { FaThLarge, FaClipboardList, FaWallet, FaUserCog, FaSignOutAlt, FaPlus, FaUserShield } from 'react-icons/fa';
import { useAuth } from '../../auth/AuthContext.jsx';
import { formatINR } from '../../lib/format.js';
import { Loader } from '../../components/ui.jsx';

const LINKS = [
  { to: '/dashboard', label: 'Overview', icon: FaThLarge, end: true },
  { to: '/dashboard/orders', label: 'My orders', icon: FaClipboardList },
  { to: '/dashboard/wallet', label: 'Wallet', icon: FaWallet },
  { to: '/dashboard/profile', label: 'Profile', icon: FaUserCog },
];

// Customer panel frame (replaces the original's customerpanel area).
export default function DashboardLayout() {
  const { user, logout } = useAuth();
  if (user?.role === 'admin') {
    return (
      <Redirect to="/admin">
        <Loader block label="Opening staff panel…" />
      </Redirect>
    );
  }
  const initial = (user.name || user.email || 'S').trim().charAt(0).toUpperCase();

  const signOut = () => logout('/');

  return (
    <section className="dash">
      <div className="container dash-inner">
        <aside className="dash-side">
          <div className="dash-user">
            <span className="dash-avatar" aria-hidden="true">
              {initial}
            </span>
            <div>
              <strong>{user.name || 'Student'}</strong>
              <small>{user.email || `${user.countryCode} ${user.phone}`}</small>
            </div>
          </div>
          <Link to="/order" className="btn btn-accent btn-block btn-sm">
            <FaPlus aria-hidden="true" /> New order
          </Link>
          <nav className="dash-nav" aria-label="Account">
            {LINKS.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end}>
                <Icon aria-hidden="true" /> {label}
              </NavLink>
            ))}
            {user.role === 'admin' && (
              <Link to="/admin">
                <FaUserShield aria-hidden="true" /> Staff panel
              </Link>
            )}
            <button type="button" onClick={signOut}>
              <FaSignOutAlt aria-hidden="true" /> Log out
            </button>
          </nav>
          <Link to="/dashboard/wallet" className="dash-wallet">
            <span>Wallet balance</span>
            <strong>{formatINR(user.walletBalance)}</strong>
          </Link>
        </aside>
        <div className="dash-main">
          <Outlet />
        </div>
      </div>
    </section>
  );
}
