import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Link, goTo } from '../lib/navigation.jsx';
import { useHydrated } from '../lib/ssr.js';
import { FaBars, FaTimes, FaChevronDown, FaShoppingCart, FaSearch, FaPenNib, FaUserCircle } from 'react-icons/fa';
import { navMenu } from '../data/siteData.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { readSession } from '../lib/storage.js';
import useScrolledPast from '../hooks/useScrolledPast.js';

export function LogoMark() {
  return (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: '100%', display: 'block' }}>
      <circle cx="50" cy="50" r="46" fill="#FAF3EA" />
      <path d="M29 58V73C29 77 38.5 81 50 81C61.5 81 71 77 71 73V58H29Z" fill="#0B2B28" />
      <rect x="22.5" y="54" width="3.5" height="19" fill="#0B2B28" />
      <path d="M24.25 70C20.5 74 18.5 78.5 18.5 82.5C18.5 86 21.2 88.5 24.25 90.5C27.3 88.5 30 86 30 82.5C30 78.5 28 74 24.25 70Z" fill="#0B2B28" />
      <polygon points="19,38 45,48 45,67 19,57" fill="#0B2B28" />
      <polygon points="45,48 79,39 79,57 45,67" fill="#E5DDD3" />
      <polygon points="19,38 45,48 55,45.5 29,35.5" fill="#E65327" />
      <polygon points="29,30 55,40 55,45.5 29,35.5" fill="#0B2B28" />
      <polygon points="29,30 55,40 65,37.5 39,27.5" fill="#E65327" />
      <polygon points="39,22 65,32 65,37.5 39,27.5" fill="#0B2B28" />
      <polygon points="39,22 65,32 79,28.5 53,18.5" fill="#E65327" />
      <polygon points="55,40 79,34 79,39 55,45.5" fill="#E5DDD3" />
      <polygon points="65,32 79,28.5 79,34 65,37.5" fill="#E5DDD3" />
    </svg>
  );
}

export function Logo({ onClick }) {
  return (
    <Link to="/" className="logo" aria-label="Assignment Help home" onClick={onClick}>
      <span className="logo-mark" aria-hidden="true">
        <LogoMark />
      </span>
      <span className="logo-text">
        <strong>
          Assignment <em>Help</em>
        </strong>
        <small>You Express, We Write</small>
      </span>
    </Link>
  );
}

const POPULAR = [
  ['Order an assignment', '/order'],
  ['Why choose us', '/why-choose-us'],
  ['Free Samples', '/free-samples'],
  ['Answers', '/answers'],
];

function SearchBox({ onClose }) {
  const [q, setQ] = useState('');
  const submit = (e) => {
    e.preventDefault();
    if (!q.trim()) return;
    goTo(`/search?q=${encodeURIComponent(q.trim())}`);
  };
  return (
    <div className="search-panel">
      <div className="container">
        <form className="search-form" role="search" onSubmit={submit}>
          <FaSearch aria-hidden="true" />
          <input
            autoFocus
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search services, subjects, tools..."
            aria-label="Search the site"
            onKeyDown={(e) => e.key === 'Escape' && onClose()}
          />
          <button type="button" onClick={onClose} aria-label="Close search">
            <FaTimes />
          </button>
        </form>
        <div className="popular-search">
          <span>Popular Search:</span>
          {POPULAR.map(([label, to]) => (
            <Link key={to} to={to} onClick={onClose}>
              {label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

/* Desktop navbar: hover (or click) opens dropdowns and the Services mega menu. */
function DesktopNav() {
  const [openItem, setOpenItem] = useState(null);
  // After a link is chosen the menu closes, even while the pointer is still over it.
  const [suppressed, setSuppressed] = useState(null);
  const items = navMenu.filter((item) => item.primary);
  const { pathname } = useLocation();
  // Any page change (link, back button, search) closes an open menu.
  useEffect(() => setOpenItem(null), [pathname]);
  const choose = (label) => {
    setOpenItem(null);
    setSuppressed(label);
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  };

  return (
    <nav className="nav-desktop" aria-label="Main">
      <ul>
        {items.map((item) => {
          const hasDropdown = item.links || item.mega;
          const isOpen = openItem === item.label;
          const cls = ['nav-item', hasDropdown && 'has-dropdown', item.mega && 'mega', isOpen && 'open', suppressed === item.label && 'suppress']
            .filter(Boolean)
            .join(' ');
          return (
            <li
              key={item.label}
              className={cls}
              onMouseLeave={() => {
                setOpenItem(null);
                setSuppressed(null);
              }}
            >
              {hasDropdown ? (
                <button type="button" className="nav-link" aria-expanded={isOpen} onClick={() => setOpenItem(isOpen ? null : item.label)}>
                  {item.label}
                </button>
              ) : (
                <Link className="nav-link" to={item.to}>
                  {item.label}
                </Link>
              )}

              {item.links && (
                <ul className="dropdown">
                  {item.links.map(([label, to]) => (
                    <li key={label}>
                      <Link to={to} onClick={() => choose(item.label)}>
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}

              {item.mega && (
                <div className="mega-menu">
                  <div className="mega-grid">
                    {item.mega.map((col) => (
                      <div key={col.title} className="mega-col">
                        <h4>
                          {col.to ? (
                            <Link to={col.to} onClick={() => choose(item.label)}>
                              {col.title}
                            </Link>
                          ) : (
                            col.title
                          )}
                        </h4>
                        <ul>
                          {col.links.map(([label, to]) => (
                            <li key={label}>
                              <Link to={to} onClick={() => choose(item.label)}>
                                {label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                  {item.footer && (
                    <div className="mega-footer">
                      {item.footer.map(([label, to]) => (
                        <Link key={to} to={to} onClick={() => choose(item.label)}>
                          {label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/* Side drawer opened by the hamburger: holds every menu item as an accordion. */
function Drawer({ open, onClose, user }) {
  const [openItem, setOpenItem] = useState(null);

  return (
    <>
      <aside className={`drawer${open ? ' open' : ''}`} aria-hidden={!open} aria-label="Menu" inert={open ? undefined : ''}>
        <div className="drawer-head">
          <Logo onClick={onClose} />
          <button type="button" className="icon-plain" onClick={onClose} aria-label="Close menu">
            <FaTimes />
          </button>
        </div>
        <ul className="drawer-list">
          {navMenu.map((item) => {
            const hasSub = item.links || item.mega;
            const isOpen = openItem === item.label;
            return (
              <li key={item.label} className={isOpen ? 'open' : ''}>
                {hasSub ? (
                  <button type="button" className="drawer-link" aria-expanded={isOpen} onClick={() => setOpenItem(isOpen ? null : item.label)}>
                    {item.label} <FaChevronDown className="chev" />
                  </button>
                ) : (
                  <Link className="drawer-link" to={item.to} onClick={onClose}>
                    {item.label}
                  </Link>
                )}
                {isOpen && item.links && (
                  <div className="drawer-sub">
                    {item.links.map(([label, to]) => (
                      <Link key={label} to={to} onClick={onClose}>
                        {label}
                      </Link>
                    ))}
                  </div>
                )}
                {isOpen && item.mega && (
                  <div className="drawer-sub">
                    {item.mega.map((col) => (
                      <div key={col.title}>
                        <span className="drawer-group">{col.title}</span>
                        {col.links.map(([label, to]) => (
                          <Link key={label} to={to} onClick={onClose}>
                            {label}
                          </Link>
                        ))}
                      </div>
                    ))}
                    {item.footer && (
                      <div>
                        <span className="drawer-group">Browse</span>
                        {item.footer.map(([label, to]) => (
                          <Link key={to} to={to} onClick={onClose}>
                            {label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <div className="drawer-actions">
          {user ? (
            user.role === 'admin' ? (
              <a href="/admin" className="btn btn-primary btn-sq" onClick={onClose}>
                Admin Panel
              </a>
            ) : (
              <Link to="/dashboard" className="btn btn-primary btn-sq" onClick={onClose}>
                My Account
              </Link>
            )
          ) : (
            <Link to="/login" className="btn btn-primary btn-sq" onClick={onClose}>
              Login
            </Link>
          )}
          <Link to="/order" className="btn btn-accent btn-sq" onClick={onClose}>
            Order Now
          </Link>
        </div>
      </aside>
      {open && <div className="nav-overlay" onClick={onClose} />}
    </>
  );
}

export default function Navbar() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const scrolled = useScrolledPast(40);
  const { user } = useAuth();
  const { pathname } = useLocation();
  // The saved order draft lives in this browser tab, so it is read after the page loads.
  const hydrated = useHydrated();
  const hasDraft = hydrated && Boolean(readSession('iah-order-draft')?.form?.service);

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [drawerOpen]);

  // Close the drawer and the search panel when the page changes.
  useEffect(() => {
    setDrawerOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  return (
    <header className={`navbar${scrolled ? ' scrolled' : ''}`} id="top">
      <div className="container navbar-inner">
        <Logo />
        <DesktopNav />
        <div className="nav-actions">
          <button type="button" className="icon-plain" aria-label="Search" aria-expanded={searchOpen} onClick={() => setSearchOpen((s) => !s)}>
            <FaSearch />
          </button>
          <Link to="/order" className="btn btn-accent btn-sq hide-xs">
            Order Now
          </Link>
          {user ? (
            user.role === 'admin' ? (
              <a href="/admin" className="btn btn-primary btn-sq hide-sm account-btn">
                <FaUserCircle aria-hidden="true" /> Admin Panel
              </a>
            ) : (
              <Link to="/dashboard" className="btn btn-primary btn-sq hide-sm account-btn">
                <FaUserCircle aria-hidden="true" /> {(user.name || 'Account').split(' ')[0]}
              </Link>
            )
          ) : (
            <Link to="/login" className="btn btn-primary btn-sq hide-sm">
              Login
            </Link>
          )}
          <Link to="/order" className="cart-btn" aria-label={hasDraft ? 'Your order (1 draft)' : 'Your order'}>
            <FaShoppingCart />
            <span className="badge">{hasDraft ? 1 : 0}</span>
          </Link>
          <button type="button" className="menu-btn" aria-label="Open menu" aria-expanded={drawerOpen} onClick={() => setDrawerOpen(true)}>
            <FaBars />
          </button>
        </div>
      </div>
      {searchOpen && <SearchBox onClose={() => setSearchOpen(false)} />}
      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} user={user} />
    </header>
  );
}
