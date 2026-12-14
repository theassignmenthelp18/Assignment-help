import { useSearchParams } from 'react-router-dom';
import { FaCheck, FaTimes, FaUndo, FaTrash, FaStar, FaRegStar } from 'react-icons/fa';
import useApi from '../../hooks/useApi.js';
import { adminApi } from '../api.js';
import { PageHeader, Card, Badge, Loading, ErrorBox, Empty, Pagination, Chips, ConfirmButton, useAction, date } from '../ui.jsx';

const TABS = [
  ['pending', 'To check'],
  ['approved', 'Published'],
  ['rejected', 'Rejected'],
];

function Stars({ rating }) {
  return (
    <span className="a-stars" role="img" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (i <= rating ? <FaStar key={i} aria-hidden="true" /> : <FaRegStar key={i} aria-hidden="true" />))}
    </span>
  );
}

export default function Reviews() {
  const [params, setParams] = useSearchParams();
  const status = TABS.some(([v]) => v === params.get('status')) ? params.get('status') : 'pending';
  const page = Number(params.get('page')) || 1;
  const { data, error, loading, reload } = useApi((opts) => adminApi.reviews({ status, page }, opts), [status, page], { keepPrevious: true });
  const [busy, run] = useAction();

  const go = (next) => setParams(Object.fromEntries(Object.entries({ status, page: 1, ...next }).filter(([k, v]) => !(k === 'status' && v === 'pending') && !(k === 'page' && v === 1))));
  const act = async (id, action, success) => {
    const r = await run(`${action}-${id}`, () => (action === 'delete' ? adminApi.deleteReview(id) : adminApi.updateReview(id, action)), success);
    if (r) reload();
  };
  const counts = data?.counts || {};

  return (
    <>
      <PageHeader title="Reviews" subtitle="Reviews customers send from the website. Only published reviews appear on the site." />
      <div className="a-toolbar">
        <Chips label="Show" options={TABS.map(([v, label]) => [v, label, counts[v] || 0])} value={status} onChange={(s) => go({ status: s })} />
      </div>
      <div className={loading && data ? 'is-refreshing' : ''}>
        {error && !data ? (
          <ErrorBox error={error} onRetry={reload} />
        ) : !data ? (
          <Loading />
        ) : !data.items.length ? (
          <Card>
            <Empty
              title={status === 'pending' ? 'All caught up' : 'No reviews here'}
              text={status === 'pending' ? 'New reviews from customers appear here for you to check.' : null}
            />
          </Card>
        ) : (
          <ul className="a-reviews">
            {data.items.map((r) => (
              <li key={r.id} className="a-card a-review">
                <div className="a-review-head">
                  <div>
                    <strong>{r.name}</strong>
                    {r.location && <small> · {r.location}</small>}
                  </div>
                  <Stars rating={r.rating} />
                </div>
                <p className="a-pre">{r.text}</p>
                <div className="a-review-foot">
                  <small>Sent {date(r.date)}</small>
                  <div className="a-row">
                    {r.status !== 'approved' && (
                      <button type="button" className="a-btn a-btn-primary" disabled={busy === `approved-${r.id}`} onClick={() => act(r.id, 'approved', 'Review published')}>
                        <FaCheck aria-hidden="true" /> Publish
                      </button>
                    )}
                    {r.status !== 'rejected' && (
                      <button type="button" className="a-btn" disabled={busy === `rejected-${r.id}`} onClick={() => act(r.id, 'rejected', 'Review rejected')}>
                        <FaTimes aria-hidden="true" /> {r.status === 'approved' ? 'Unpublish' : 'Reject'}
                      </button>
                    )}
                    {r.status !== 'pending' && (
                      <button type="button" className="a-btn a-btn-ghost" disabled={busy === `pending-${r.id}`} onClick={() => act(r.id, 'pending', 'Moved back to “To check”')}>
                        <FaUndo aria-hidden="true" /> Back to “To check”
                      </button>
                    )}
                    <ConfirmButton className="a-btn a-btn-ghost" question="Delete this review for good?" confirmLabel="Delete" onConfirm={() => act(r.id, 'delete', 'Review deleted')}>
                      <FaTrash aria-hidden="true" /> Delete
                    </ConfirmButton>
                  </div>
                </div>
                {r.status === 'approved' && <Badge tone="good">On the website</Badge>}
              </li>
            ))}
          </ul>
        )}
        {data && <Pagination page={data.page} pages={data.pages} onChange={(p) => go({ page: p })} />}
      </div>
    </>
  );
}
