import { Link, useClientSearchParams } from '../../lib/navigation.jsx';
import api from '../../api/index.js';
import useApi from '../../hooks/useApi.js';
import usePageTitle from '../../hooks/usePageTitle.js';
import { Loader, ErrorState, EmptyState } from '../../components/ui.jsx';
import OrderTable from './OrderTable.jsx';

const FILTERS = [
  ['', 'All'],
  ['active', 'Active'],
  ['completed', 'Completed'],
];

export default function OrdersPage() {
  usePageTitle('My orders');
  const [params, setParams] = useClientSearchParams();
  const status = FILTERS.some(([v]) => v === params.get('status')) ? params.get('status') : '';
  const { data, error, loading, reload } = useApi((opts) => api.orders.list({ status }, opts), [status], { keepPrevious: true });

  return (
    <>
      <div className="dash-head">
        <h1>My orders</h1>
        <Link to="/order" className="btn btn-accent">
          New order
        </Link>
      </div>

      <div className="filter-chips" role="group" aria-label="Filter orders">
        {FILTERS.map(([value, label]) => (
          <button
            key={value || 'all'}
            type="button"
            className={status === value ? 'active' : ''}
            aria-pressed={status === value}
            onClick={() => setParams(value ? { status: value } : {}, { replace: true })}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="dash-card">
        {loading && !data && <Loader />}
        {error && <ErrorState error={error} onRetry={reload} />}
        {data && data.length === 0 && (
          <EmptyState
            title={status ? `No ${status} orders` : 'No orders yet'}
            text="Orders you place appear here with their status and deadline."
            action={
              <Link to="/order" className="btn btn-accent btn-sm">
                Place an order
              </Link>
            }
          />
        )}
        {data && data.length > 0 && <OrderTable orders={data} />}
      </div>
    </>
  );
}
