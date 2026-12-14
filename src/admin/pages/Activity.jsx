import { Link, useSearchParams } from 'react-router-dom';
import useApi from '../../hooks/useApi.js';
import { adminApi } from '../api.js';
import { PageHeader, Card, Loading, ErrorBox, Empty, Pagination, dateTime, relative } from '../ui.jsx';

const LINKS = {
  order: (id) => `/orders/${id}`,
  customer: (id) => `/customers/${id}`,
  coupon: () => '/coupons',
  writer: () => '/writers',
  review: () => '/reviews?status=approved',
  lead: () => '/inbox?status=',
  settings: () => '/settings',
};

export default function Activity() {
  const [params, setParams] = useSearchParams();
  const page = Number(params.get('page')) || 1;
  const { data, error, loading, reload } = useApi((opts) => adminApi.activity({ page }, opts), [page], { keepPrevious: true });

  return (
    <>
      <PageHeader title="Activity log" subtitle="Every change made in this panel: who did it and when." />
      <Card className={loading && data ? 'is-refreshing' : ''}>
        {error && !data ? (
          <ErrorBox error={error} onRetry={reload} />
        ) : !data ? (
          <Loading />
        ) : !data.items.length ? (
          <Empty title="Nothing yet" text="Changes made by staff appear here." />
        ) : (
          <ol className="a-log">
            {data.items.map((a) => {
              const to = LINKS[a.targetType]?.(a.targetId);
              return (
                <li key={a.id}>
                  <time dateTime={a.at} title={dateTime(a.at)}>
                    {relative(a.at)}
                  </time>
                  <div>
                    <p>{to ? <Link to={to}>{a.summary}</Link> : a.summary}</p>
                    <small>
                      {a.actor} · {dateTime(a.at)}
                    </small>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
        {data && <Pagination page={data.page} pages={data.pages} onChange={(p) => setParams(p > 1 ? { page: String(p) } : {})} />}
      </Card>
    </>
  );
}
