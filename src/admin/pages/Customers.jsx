import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import useApi from '../../hooks/useApi.js';
import { adminApi } from '../api.js';
import { PageHeader, Card, Badge, Loading, ErrorBox, Empty, Pagination, Chips, SearchBox, ExportButton, money, date, relative } from '../ui.jsx';

const FILTERS = [
  ['', 'All accounts'],
  ['staff', 'Staff'],
  ['disabled', 'Disabled'],
];
const SORTS = [
  ['', 'Newest first'],
  ['name', 'Name (A–Z)'],
  ['spent', 'Paid the most'],
  ['orders', 'Most orders'],
];

export function AccountBadges({ user }) {
  return (
    <>
      {user.owner ? <Badge tone="brand">Owner</Badge> : user.role === 'admin' ? <Badge tone="brand">Staff</Badge> : null}
      {user.disabled && <Badge tone="critical">Disabled</Badge>}
    </>
  );
}

export default function Customers() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const query = { q: params.get('q') || '', filter: params.get('filter') || '', sort: params.get('sort') || '', page: Number(params.get('page')) || 1 };
  const set = (changes) => {
    const next = { ...query, page: 1, ...changes };
    setParams(Object.fromEntries(Object.entries(next).filter(([k, v]) => v && !(k === 'page' && v === 1))));
  };
  const { data, error, loading, reload } = useApi((opts) => adminApi.customers(query, opts), [params.toString()], { keepPrevious: true });
  const filtered = query.q || query.filter;

  return (
    <>
      <PageHeader
        title="Customers"
        subtitle={data ? `${data.total} account${data.total === 1 ? '' : 's'}${filtered ? ' match' : ''}` : 'Everyone with an account'}
        actions={<ExportButton kind="customers" />}
      />
      <div className="a-toolbar">
        <Chips label="Show" options={FILTERS} value={query.filter} onChange={(filter) => set({ filter })} />
        <div className="a-toolbar-row">
          <SearchBox value={query.q} onSubmit={(q) => set({ q })} placeholder="Name, email or phone" />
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
      </div>

      <Card className={loading && data ? 'is-refreshing' : ''}>
        {error && !data ? (
          <ErrorBox error={error} onRetry={reload} />
        ) : !data ? (
          <Loading />
        ) : !data.items.length ? (
          <Empty title={filtered ? 'No accounts match' : 'No customers yet'} text={filtered ? 'Try another search.' : 'Accounts appear here when people register.'} />
        ) : (
          <div className="a-table-wrap">
            <table className="a-table a-table-click">
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Phone</th>
                  <th scope="col" className="num">
                    Orders
                  </th>
                  <th scope="col" className="num">
                    Paid
                  </th>
                  <th scope="col" className="num">
                    Wallet
                  </th>
                  <th scope="col">Joined</th>
                  <th scope="col">Last login</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((u) => (
                  <tr key={u.id} onClick={(e) => !e.target.closest('a') && navigate(`/customers/${u.id}`)}>
                    <td data-label="Name">
                      <span className="a-title-row">
                        <Link to={`/customers/${u.id}`} className="a-strong-link">
                          {u.name}
                        </Link>
                        <AccountBadges user={u} />
                      </span>
                      <small className="a-cell-sub">{u.email || 'No email'}</small>
                    </td>
                    <td data-label="Phone">
                      {u.phone || <span className="a-muted">—</span>}
                      {u.phone && !u.phoneVerified && <small className="a-cell-sub">not verified</small>}
                    </td>
                    <td data-label="Orders" className="num">
                      {u.orders}
                    </td>
                    <td data-label="Paid" className="num">
                      {money(u.spent)}
                    </td>
                    <td data-label="Wallet" className="num">
                      {money(u.wallet)}
                    </td>
                    <td data-label="Joined">{date(u.createdAt)}</td>
                    <td data-label="Last login">{u.lastLoginAt ? relative(u.lastLoginAt) : <span className="a-muted">Never</span>}</td>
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
