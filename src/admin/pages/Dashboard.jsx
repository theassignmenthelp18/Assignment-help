import { useState } from 'react';
import { Link } from 'react-router-dom';
import useApi from '../../hooks/useApi.js';
import { adminApi } from '../api.js';
import { useStaff } from '../auth.jsx';
import ColumnChart from '../ColumnChart.jsx';
import { PageHeader, Card, StatTile, StatusBadge, Badge, Loading, ErrorBox, Chips, money, relative, dateTime } from '../ui.jsx';

const RANGES = [
  [7, 'Last 7 days'],
  [30, 'Last 30 days'],
  [90, 'Last 90 days'],
];
const LEAD_TYPES = { callback: 'Callback', call: 'Call request', whatsapp: 'WhatsApp', offer: 'Offer claim', contact: 'Contact form', hire: 'Hire a writer' };

const compact = (n) => new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
const revenueFormat = (v, short) => (short ? `INR ${compact(v)}` : money(v));
const ordersFormat = (v, short) => (short ? String(v) : `${v} order${v === 1 ? '' : 's'}`);

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export default function Dashboard() {
  const { user } = useStaff();
  const [days, setDays] = useState(30);
  const { data, error, loading, reload } = useApi((opts) => adminApi.summary(days, opts), [days], { keepPrevious: true });

  if (error && !data) return <ErrorBox error={error} onRetry={reload} />;
  if (!data) return <Loading />;

  const rangeLabel = RANGES.find(([d]) => d === days)?.[1].toLowerCase();

  return (
    <>
      <PageHeader title={`${greeting()}, ${(user.name || '').split(' ')[0] || 'there'}`} subtitle="Here is what needs attention today." />

      <section className="a-section" aria-labelledby="attention-title">
        <h2 id="attention-title" className="a-section-title">
          Needs attention
        </h2>
        <div className="a-stats">
          <StatTile
            label="Overdue orders"
            value={data.overdue}
            hint={data.overdue ? 'Past the deadline, not delivered' : 'Nothing overdue'}
            tone={data.overdue ? 'critical' : 'good'}
            to="/orders?view=overdue"
          />
          <StatTile label="Due in 48 hours" value={data.dueSoon.length} hint="Being written now" to="/orders?view=due-soon" />
          <StatTile label="Awaiting payment" value={data.awaitingPayment} hint="Placed, not paid yet" to="/orders?status=pending_payment" />
          <StatTile label="New requests" value={data.newLeads} hint="Calls, chats and forms" tone={data.newLeads ? 'warning' : undefined} to="/inbox" />
          <StatTile label="Reviews to check" value={data.pendingReviews} hint="Waiting to be published" to="/reviews" />
        </div>
      </section>

      <section className="a-section" aria-labelledby="perf-title">
        <div className="a-section-head">
          <h2 id="perf-title" className="a-section-title">
            Performance
          </h2>
          <Chips label="Time range" options={RANGES} value={days} onChange={setDays} />
        </div>
        <div className={`a-stats ${loading ? 'is-refreshing' : ''}`}>
          <StatTile label="Revenue received" value={money(data.revenuePeriod)} hint={rangeLabel} />
          <StatTile label="Orders paid" value={data.paidOrdersPeriod} hint={rangeLabel} />
          <StatTile label="New customers" value={data.newCustomersPeriod} hint={`${data.customers} accounts in total`} />
          <StatTile label="Being written" value={data.working} hint="In progress or in quality check" to="/orders?status=in_progress" />
        </div>
        <div className="a-chart-grid-2">
          <Card>
            <ColumnChart title="Revenue received" unit="INR per day" data={data.series} valueKey="revenue" format={revenueFormat} loading={loading} />
          </Card>
          <Card>
            <ColumnChart title="New orders" unit="orders placed per day" data={data.series} valueKey="orders" format={ordersFormat} loading={loading} integer />
          </Card>
        </div>
      </section>

      <div className="a-grid-2">
        <Card title="Due in the next 48 hours" actions={<Link to="/orders?view=due-soon">All</Link>}>
          {data.dueSoon.length ? (
            <ul className="a-list">
              {data.dueSoon.map((o) => (
                <li key={o.id}>
                  <Link to={`/orders/${o.id}`} className="a-list-main">
                    <strong>{o.id}</strong>
                    <span>
                      {o.service} · {o.customer}
                    </span>
                  </Link>
                  <span className="a-list-side">
                    <Badge tone="warning" title={dateTime(o.deadline)}>
                      due {relative(o.deadline)}
                    </Badge>
                    <small>{o.writer || 'No writer'}</small>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="a-muted">No orders are due in the next 48 hours.</p>
          )}
        </Card>

        <Card title="New requests" actions={<Link to="/inbox">Inbox</Link>}>
          {data.recentLeads.length ? (
            <ul className="a-list">
              {data.recentLeads.map((l) => (
                <li key={l.id}>
                  <Link to="/inbox" className="a-list-main">
                    <strong>{l.name || l.contact || 'Visitor'}</strong>
                    <span>
                      {LEAD_TYPES[l.type] || l.type}
                      {l.name && l.contact ? ` · ${l.contact}` : ''}
                    </span>
                  </Link>
                  <span className="a-list-side">
                    <small>{relative(l.at)}</small>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="a-muted">No new requests. Calls, WhatsApp chats and contact forms appear here.</p>
          )}
        </Card>
      </div>

      <Card title="Latest orders" actions={<Link to="/orders">All orders</Link>}>
        {data.recentOrders.length ? (
          <div className="a-table-wrap">
            <table className="a-table">
              <thead>
                <tr>
                  <th scope="col">Order</th>
                  <th scope="col">Customer</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="num">
                    Total
                  </th>
                  <th scope="col">Placed</th>
                </tr>
              </thead>
              <tbody>
                {data.recentOrders.map((o) => (
                  <tr key={o.id}>
                    <td data-label="Order">
                      <Link to={`/orders/${o.id}`} className="a-strong-link">
                        {o.id}
                      </Link>
                      <small className="a-cell-sub">{o.service}</small>
                    </td>
                    <td data-label="Customer">{o.customer}</td>
                    <td data-label="Status">
                      <StatusBadge status={o.status} />
                    </td>
                    <td data-label="Total" className="num">
                      {money(o.total)}
                    </td>
                    <td data-label="Placed">{relative(o.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="a-muted">No orders yet. They appear here as soon as customers place them.</p>
        )}
      </Card>
    </>
  );
}
