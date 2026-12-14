import { Link, useSearchParams } from 'react-router-dom';
import useApi from '../../hooks/useApi.js';
import { adminApi } from '../api.js';
import { PageHeader, Card, Badge, Loading, ErrorBox, Empty, Pagination, Chips, ExportButton, money, dateTime } from '../ui.jsx';

const STATUSES = [
  ['', 'All'],
  ['paid', 'Paid'],
  ['created', 'Started, not completed'],
  ['failed', 'Failed'],
];
const PROVIDERS = [
  ['', 'Any method'],
  ['stripe', 'Stripe'],
  ['razorpay', 'Razorpay'],
  ['manual', 'Recorded by staff'],
];
const PROVIDER_NAMES = Object.fromEntries(PROVIDERS.filter(([v]) => v));
const STATUS_TONES = { paid: ['good', 'Paid'], created: ['neutral', 'Started'], failed: ['critical', 'Failed'] };

function receivedLabel(provider) {
  if (provider === 'manual') return 'Received outside the website';
  return provider ? `Received via ${PROVIDER_NAMES[provider]}` : 'Received';
}

export default function Payments() {
  const [params, setParams] = useSearchParams();
  const query = { status: params.get('status') || '', provider: params.get('provider') || '', page: Number(params.get('page')) || 1 };
  const set = (changes) => {
    const next = { ...query, page: 1, ...changes };
    setParams(Object.fromEntries(Object.entries(next).filter(([k, v]) => v && !(k === 'page' && v === 1))));
  };
  const { data, error, loading, reload } = useApi((opts) => adminApi.payments(query, opts), [params.toString()], { keepPrevious: true });

  return (
    <>
      <PageHeader
        title="Payments"
        subtitle="Every payment attempt: online checkouts and payments recorded by staff."
        actions={<ExportButton kind="payments" />}
      />
      <div className="a-toolbar">
        <Chips label="Status" options={STATUSES} value={query.status} onChange={(status) => set({ status })} />
        <Chips label="Method" options={PROVIDERS} value={query.provider} onChange={(provider) => set({ provider })} />
      </div>

      {data && (
        <div className={`a-stats a-stats-2 ${loading ? 'is-refreshing' : ''}`}>
          <div className="a-stat">
            <span className="a-stat-label">{receivedLabel(query.provider)}</span>
            <strong className="a-stat-value">{money(data.paidTotal)}</strong>
            <span className="a-stat-hint">completed payments, all time</span>
          </div>
          <div className="a-stat">
            <span className="a-stat-label">Payments shown</span>
            <strong className="a-stat-value">{data.total}</strong>
            <span className="a-stat-hint">with the filters above</span>
          </div>
        </div>
      )}

      <Card className={loading && data ? 'is-refreshing' : ''}>
        {error && !data ? (
          <ErrorBox error={error} onRetry={reload} />
        ) : !data ? (
          <Loading />
        ) : !data.items.length ? (
          <Empty title="No payments" text={query.status || query.provider ? 'Nothing matches these filters.' : 'Payments appear here when customers check out.'} />
        ) : (
          <div className="a-table-wrap">
            <table className="a-table">
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Order</th>
                  <th scope="col">Method</th>
                  <th scope="col">Reference</th>
                  <th scope="col" className="num">
                    Amount
                  </th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((p) => {
                  const [tone, label] = STATUS_TONES[p.status] || ['neutral', p.status];
                  return (
                    <tr key={p.id}>
                      <td data-label="Date">{dateTime(p.paidAt || p.createdAt)}</td>
                      <td data-label="Order">
                        <Link to={`/orders/${p.order}`} className="a-strong-link">
                          {p.order}
                        </Link>
                        <small className="a-cell-sub">{p.customer}</small>
                      </td>
                      <td data-label="Method">
                        {PROVIDER_NAMES[p.provider] || p.provider}
                        {(p.method || p.recordedBy) && (
                          <small className="a-cell-sub">
                            {p.method}
                            {p.recordedBy ? `${p.method ? ' · ' : ''}by ${p.recordedBy}` : ''}
                          </small>
                        )}
                      </td>
                      <td data-label="Reference" className="a-mono">
                        {p.reference || <span className="a-muted">—</span>}
                      </td>
                      <td data-label="Amount" className="num">
                        {money(p.amount)}
                        {p.wallet > 0 && <small className="a-cell-sub">+ {money(p.wallet)} wallet</small>}
                      </td>
                      <td data-label="Status">
                        <Badge tone={tone}>{label}</Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {data && <Pagination page={data.page} pages={data.pages} onChange={(page) => set({ page })} />}
      </Card>
    </>
  );
}
