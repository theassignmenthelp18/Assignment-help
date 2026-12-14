import { Link } from '../../lib/navigation.jsx';
import { FaGift } from 'react-icons/fa';
import api from '../../api/index.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import useApi from '../../hooks/useApi.js';
import usePageTitle from '../../hooks/usePageTitle.js';
import { formatINR } from '../../lib/format.js';
import { Loader, ErrorState, EmptyState, Alert } from '../../components/ui.jsx';
import OrderTable, { ACTIVE_STATUSES } from './OrderTable.jsx';

export default function DashboardHome() {
  usePageTitle('My account');
  const { user } = useAuth();
  const { data: orders, error, loading, reload } = useApi((opts) => api.orders.list({}, opts), []);
  const { data: settings } = useApi(() => api.meta.config(), []);

  const list = orders || [];
  const active = list.filter((o) => ACTIVE_STATUSES.includes(o.status));
  const completed = list.filter((o) => ['delivered', 'completed'].includes(o.status));
  const unpaid = list.filter((o) => o.status === 'pending_payment');
  const firstName = (user.name || 'there').split(' ')[0];

  return (
    <>
      <div className="dash-head">
        <div>
          <h1>Hello, {firstName}</h1>
          <p className="muted">Here is what is happening with your orders.</p>
        </div>
        <Link to="/order" className="btn btn-accent">
          Place a new order
        </Link>
      </div>

      <div className="dash-stats">
        <Link to="/dashboard/orders?status=active" className="dash-stat">
          <span>Active orders</span>
          <strong>{orders ? active.length : '–'}</strong>
        </Link>
        <Link to="/dashboard/orders?status=completed" className="dash-stat">
          <span>Completed</span>
          <strong>{orders ? completed.length : '–'}</strong>
        </Link>
        <Link to="/dashboard/wallet" className="dash-stat">
          <span>Wallet balance</span>
          <strong>{formatINR(user.walletBalance)}</strong>
        </Link>
      </div>

      {unpaid.length > 0 && (
        <Alert tone="warning">
          {unpaid.length === 1 ? 'One order is' : `${unpaid.length} orders are`} waiting for payment.{' '}
          <Link to={`/dashboard/orders/${encodeURIComponent(unpaid[0].id)}`}>Pay now</Link>
        </Alert>
      )}

      {!user.phoneVerified && settings?.phoneVerification && (
        <div className="promo-card">
          <FaGift className="promo-icon" aria-hidden="true" />
          <div>
            <strong>Get INR 500 in your wallet</strong>
            <p>Confirm your mobile number once and we add INR 500 to spend on any order.</p>
          </div>
          <Link to="/dashboard/wallet" className="btn btn-primary btn-sm">
            Claim now
          </Link>
        </div>
      )}

      <div className="dash-card">
        <div className="dash-card-head">
          <h2>Recent orders</h2>
          {list.length > 0 && <Link to="/dashboard/orders">View all</Link>}
        </div>
        {loading && <Loader />}
        {error && <ErrorState error={error} onRetry={reload} />}
        {orders && list.length === 0 && (
          <EmptyState
            title="No orders yet"
            text="Place your first order and track it here."
            action={
              <Link to="/order" className="btn btn-accent btn-sm">
                Place your first order
              </Link>
            }
          />
        )}
        {list.length > 0 && <OrderTable orders={list.slice(0, 5)} />}
      </div>
    </>
  );
}
