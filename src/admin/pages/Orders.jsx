import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import useApi from '../../hooks/useApi.js';
import { adminApi } from '../api.js';
import {
  PageHeader,
  Card,
  StatusBadge,
  Badge,
  Loading,
  ErrorBox,
  Empty,
  Pagination,
  Chips,
  SearchBox,
  ExportButton,
  STATUS_LABELS,
  money,
  date,
  relative,
  dateTime,
} from '../ui.jsx';

const VIEWS = [
  ['', 'All orders'],
  ['overdue', 'Overdue'],
  ['due-soon', 'Due in 48 h'],
  ['unpaid', 'Not paid'],
];
const SORTS = [
  ['', 'Newest first'],
  ['oldest', 'Oldest first'],
  ['deadline', 'Deadline (soonest)'],
];

export default function Orders() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const query = {
    status: params.get('status') || '',
    view: params.get('view') || '',
    q: params.get('q') || '',
    sort: params.get('sort') || '',
    customer: params.get('customer') || '',
    page: Number(params.get('page')) || 1,
  };
  const set = (changes) => {
    const next = { ...query, page: 1, ...changes };
    const clean = Object.fromEntries(Object.entries(next).filter(([k, v]) => v && !(k === 'page' && v === 1)));
    setParams(clean);
  };
  const { data, error, loading, reload } = useApi((opts) => adminApi.orders(query, opts), [params.toString()], { keepPrevious: true });
  const filtered = query.status || query.view || query.q || query.customer;

  return (
    <>
      <PageHeader
        title="Orders"
        subtitle={data ? `${data.total} order${data.total === 1 ? '' : 's'}${filtered ? ' match' : ' in total'}` : 'All customer orders'}
        actions={<ExportButton kind="orders" />}
      />

      <div className="a-toolbar">
        <Chips label="Show" options={VIEWS} value={query.view} onChange={(view) => set({ view })} />
        <div className="a-toolbar-row">
          <SearchBox value={query.q} onSubmit={(q) => set({ q })} placeholder="Order number, customer, topic or writer" />
          <label className="a-select-inline">
            <span>Status</span>
            <select value={query.status} onChange={(e) => set({ status: e.target.value })}>
              <option value="">Any status</option>
              {Object.entries(STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="a-select-inline">
            <span>Sort</span>
            <select value={query.sort} onChange={(e) => set({ sort: e.target.value })}>
              {SORTS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
        {query.customer && (
          <p className="a-filter-note">
            Showing one customer’s orders.{' '}
            <button type="button" className="a-link-btn" onClick={() => set({ customer: '' })}>
              Show everyone’s
            </button>
          </p>
        )}
      </div>

      <Card className={loading && data ? 'is-refreshing' : ''}>
        {error && !data ? (
          <ErrorBox error={error} onRetry={reload} />
        ) : !data ? (
          <Loading />
        ) : !data.items.length ? (
          <Empty
            title={filtered ? 'No orders match' : 'No orders yet'}
            text={filtered ? 'Try another filter or search.' : 'Orders appear here as soon as customers place them on the website.'}
          />
        ) : (
          <div className="a-table-wrap">
            <table className="a-table a-table-click">
              <thead>
                <tr>
                  <th scope="col">Order</th>
                  <th scope="col">Customer</th>
                  <th scope="col">Status</th>
                  <th scope="col">Deadline</th>
                  <th scope="col">Writer</th>
                  <th scope="col" className="num">
                    Total
                  </th>
                  <th scope="col">Placed</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((o) => (
                  <tr key={o.id} onClick={(e) => !e.target.closest('a') && navigate(`/orders/${o.id}`)}>
                    <td data-label="Order">
                      <Link to={`/orders/${o.id}`} className="a-strong-link">
                        {o.id}
                      </Link>
                      <small className="a-cell-sub">
                        {o.service} · {o.pages} page{o.pages === 1 ? '' : 's'}
                      </small>
                    </td>
                    <td data-label="Customer">
                      {o.customer}
                      <small className="a-cell-sub">{o.customerEmail}</small>
                    </td>
                    <td data-label="Status">
                      <StatusBadge status={o.status} />
                      {o.overdue && <Badge tone="critical">Overdue</Badge>}
                    </td>
                    <td data-label="Deadline" title={dateTime(o.deadline)}>
                      {o.paidAt || o.status !== 'pending_payment' ? (
                        <>
                          {date(o.deadline)}
                          <small className={`a-cell-sub ${o.overdue ? 'tone-critical' : ''}`}>{relative(o.deadline)}</small>
                        </>
                      ) : (
                        <span className="a-muted">Starts when paid</span>
                      )}
                    </td>
                    <td data-label="Writer">{o.writer || <span className="a-muted">Not assigned</span>}</td>
                    <td data-label="Total" className="num">
                      {money(o.total)}
                      {!o.paidAt && <small className="a-cell-sub">not paid</small>}
                    </td>
                    <td data-label="Placed">{relative(o.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && <Pagination page={data.page} pages={data.pages} onChange={(page) => set({ page })} />}
      </Card>
    </>
  );
}
