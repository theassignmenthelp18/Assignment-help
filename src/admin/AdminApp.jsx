import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useStaff, OWNER_PENDING } from './auth.jsx';
import Shell from './Shell.jsx';
import LoginPage from './pages/LoginPage.jsx';
import { Loading } from './ui.jsx';

// Each section loads on demand.
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const Orders = lazy(() => import('./pages/Orders.jsx'));
const OrderDetail = lazy(() => import('./pages/OrderDetail.jsx'));
const Customers = lazy(() => import('./pages/Customers.jsx'));
const CustomerDetail = lazy(() => import('./pages/CustomerDetail.jsx'));
const Payments = lazy(() => import('./pages/Payments.jsx'));
const Inbox = lazy(() => import('./pages/Inbox.jsx'));
const Reviews = lazy(() => import('./pages/Reviews.jsx'));
const Coupons = lazy(() => import('./pages/Coupons.jsx'));
const Writers = lazy(() => import('./pages/Writers.jsx'));
const Staff = lazy(() => import('./pages/Staff.jsx'));
const Activity = lazy(() => import('./pages/Activity.jsx'));
const Settings = lazy(() => import('./pages/Settings.jsx'));

function TitleSync() {
  const { pathname } = useLocation();
  useEffect(() => {
    const section = pathname.split('/')[1] || 'dashboard';
    document.title = `${section.charAt(0).toUpperCase()}${section.slice(1)} | Staff panel`;
  }, [pathname]);
  return null;
}

function RequireStaff({ children }) {
  const { user, ready, logout } = useStaff();
  const location = useLocation();
  if (!ready) return <Loading label="Checking your session…" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (user.role !== 'admin') {
    return (
      <div className="a-gate">
        <div className="a-gate-card">
          <h1>No staff access</h1>
          {user.ownerPending ? (
            <p>
              You are signed in as {user.email}. {OWNER_PENDING}
            </p>
          ) : (
            <p>
              You are signed in as {user.email || user.name}, which is a customer account. Ask an owner to add you under <strong>Staff</strong>.
            </p>
          )}
          <div className="a-row">
            <a className="a-btn" href="/">
              Go to the website
            </a>
            <button type="button" className="a-btn a-btn-primary" onClick={logout}>
              Log in with another account
            </button>
          </div>
        </div>
      </div>
    );
  }
  return children;
}

function NotFound() {
  return (
    <div className="a-empty a-notfound">
      <strong>Page not found</strong>
      <p>This part of the staff panel does not exist.</p>
    </div>
  );
}

export default function AdminApp() {
  return (
    <>
      <TitleSync />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          element={
            <RequireStaff>
              <Shell />
            </RequireStaff>
          }
        >
          {[
            ['/', Dashboard],
            ['/orders', Orders],
            ['/orders/:orderId', OrderDetail],
            ['/customers', Customers],
            ['/customers/:customerId', CustomerDetail],
            ['/payments', Payments],
            ['/inbox', Inbox],
            ['/reviews', Reviews],
            ['/coupons', Coupons],
            ['/writers', Writers],
            ['/staff', Staff],
            ['/activity', Activity],
            ['/settings', Settings],
          ].map(([path, Page]) => (
            <Route
              key={path}
              path={path}
              element={
                <Suspense fallback={<Loading />}>
                  <Page />
                </Suspense>
              }
            />
          ))}
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </>
  );
}
