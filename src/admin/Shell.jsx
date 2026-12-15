// Staff panel frame: sidebar navigation (with live counts), top bar, page area.
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  FaThLarge,
  FaClipboardList,
  FaUsers,
  FaCreditCard,
  FaInbox,
  FaStar,
  FaTags,
  FaUserEdit,
  FaUserShield,
  FaHistory,
  FaCog,
  FaBars,
  FaTimes,
  FaExternalLinkAlt,
  FaSignOutAlt,
  FaPenNib,
} from 'react-icons/fa';
import { useStaff } from './auth.jsx';
import { adminApi, onAdminMutate, prefetchAdmin } from './api.js';

const SECTIONS = [
  {
    label: 'Work',
    links: [
      { to: '/', label: 'Dashboard', icon: FaThLarge, end: true },
      { to: '/orders', label: 'Orders', icon: FaClipboardList, badge: (b) => b.overdue, badgeTone: 'critical', badgeTitle: 'overdue' },
      { to: '/inbox', label: 'Inbox', icon: FaInbox, badge: (b) => b.newLeads, badgeTitle: 'new requests' },
      { to: '/reviews', label: 'Reviews', icon: FaStar, badge: (b) => b.pendingReviews, badgeTitle: 'to check' },
    ],
  },
  {
    label: 'People and money',
    links: [
      { to: '/customers', label: 'Customers', icon: FaUsers },
      { to: '/payments', label: 'Payments', icon: FaCreditCard, badge: (b) => b.awaitingPayment, badgeTitle: 'orders awaiting payment' },
    ],
  },
  {
    label: 'Website',
    links: [
      { to: '/coupons', label: 'Coupons', icon: FaTags },
      { to: '/writers', label: 'Writers', icon: FaUserEdit },
    ],
  },
  {
    label: 'Settings',
    links: [
      { to: '/staff', label: 'Staff', icon: FaUserShield },
      { to: '/activity', label: 'Activity log', icon: FaHistory },
      { to: '/settings', label: 'Settings', icon: FaCog },
    ],
  },
];

const PREFETCH_BY_PATH = {
  '/': () => adminApi.summary(30),
  '/orders': () => adminApi.orders({ page: 1 }),
  '/payments': () => adminApi.payments({ page: 1 }),
  '/customers': () => adminApi.customers({ page: 1 }),
  '/inbox': () => adminApi.inbox({ page: 1 }),
  '/reviews': () => adminApi.reviews({ page: 1 }),
  '/coupons': () => adminApi.coupons(),
  '/writers': () => adminApi.writers(),
  '/staff': () => adminApi.staff(),
  '/activity': () => adminApi.activity({ page: 1 }),
  '/settings': () => adminApi.settings(),
};

export default function Shell() {
  const { user, logout } = useStaff();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [badges, setBadges] = useState({});

  // Close the phone menu on navigation; refresh counts from cache or background poll.
  useEffect(() => {
    setMenuOpen(false);
    adminApi.badges().then(setBadges).catch(() => {});
  }, [location.pathname]);
  useEffect(() => {
    const refreshBadges = () => adminApi.badges({ fresh: true }).then(setBadges).catch(() => {});
    const offMutate = onAdminMutate(refreshBadges);
    const id = setInterval(refreshBadges, 60_000);
    return () => {
      offMutate();
      clearInterval(id);
    };
  }, []);
  useEffect(() => {
    if (user?.role !== 'admin') return undefined;
    const warm = () => {
      ['/orders', '/payments', '/'].forEach((path) => prefetchAdmin(PREFETCH_BY_PATH[path]));
    };
    if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(warm, { timeout: 1200 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = setTimeout(warm, 150);
    return () => clearTimeout(timer);
  }, [user?.role]);

  return (
    <div className={`a-shell ${menuOpen ? 'menu-open' : ''}`}>
      <a href="#a-main" className="a-skip">
        Skip to content
      </a>
      <aside className="a-side" aria-label="Staff panel">
        <div className="a-brand">
          <span className="a-brand-mark" aria-hidden="true">
            <FaPenNib />
          </span>
          <span>
            <strong>Assignment</strong>
            <small>Staff panel</small>
          </span>
          <button type="button" className="a-btn a-btn-icon a-side-close" onClick={() => setMenuOpen(false)} aria-label="Close menu">
            <FaTimes aria-hidden="true" />
          </button>
        </div>
        <nav className="a-nav">
          {SECTIONS.map((section) => (
            <div key={section.label} className="a-nav-group">
              <span className="a-nav-label">{section.label}</span>
              {section.links.map(({ to, label, icon: Icon, end, badge, badgeTone, badgeTitle }) => {
                const count = badge ? badge(badges) : 0;
                const warmRoute = () => prefetchAdmin(PREFETCH_BY_PATH[to]);
                return (
                  <NavLink key={to} to={to} end={end} onMouseEnter={warmRoute} onFocus={warmRoute}>
                    <Icon aria-hidden="true" />
                    <span>{label}</span>
                    {count > 0 && (
                      <span className={`a-nav-badge ${badgeTone ? `tone-${badgeTone}` : ''}`} aria-label={`${count} ${badgeTitle}`}>
                        {count}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>
      </aside>
      <div className="a-overlay" onClick={() => setMenuOpen(false)} aria-hidden="true" />

      <div className="a-body">
        <header className="a-top">
          <button type="button" className="a-btn a-btn-icon a-menu-btn" onClick={() => setMenuOpen(true)} aria-label="Open menu">
            <FaBars aria-hidden="true" />
          </button>
          <div className="a-top-spacer" />
          <div className="a-user">
            <span className="a-avatar" aria-hidden="true">
              {(user.name || 'S').trim().charAt(0).toUpperCase()}
            </span>
            <span className="a-user-text a-hide-sm">
              <strong>{user.name}</strong>
              <small>{user.email}</small>
            </span>
            <button type="button" className="a-btn a-btn-icon a-btn-ghost" onClick={logout} aria-label="Log out" title="Log out">
              <FaSignOutAlt aria-hidden="true" />
            </button>
          </div>
        </header>
        <main id="a-main" className="a-main" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
