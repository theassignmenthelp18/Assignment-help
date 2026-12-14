import { useEffect, useState } from 'react';
import { Link, useClientSearchParams } from '../lib/navigation.jsx';
import { FaCheckCircle, FaSearch } from 'react-icons/fa';
import api from '../api/index.js';
import useApi from '../hooks/useApi.js';
import usePageTitle from '../hooks/usePageTitle.js';
import { PageHeader, Loader, ErrorState, EmptyState, Pagination } from '../components/ui.jsx';
import { Stars, Avatar } from '../components/common.jsx';

export default function WritersPage() {
  usePageTitle('Hire Academic Writers', 'Browse verified Ph.D. and Master’s qualified writers by subject and rating.');
  const [params, setParams] = useClientSearchParams();
  const q = params.get('q') || '';
  const subject = params.get('subject') || '';
  const minRating = params.get('minRating') || '';
  const sort = params.get('sort') || 'rating';
  const page = Number(params.get('page')) || 1;
  const [search, setSearch] = useState(q);
  useEffect(() => setSearch(q), [q]);

  const { data, loading, error, reload } = useApi(
    (o) => api.writers.list({ q, subject, minRating, sort, page }, o),
    [q, subject, minRating, sort, page],
    { keepPrevious: true }
  );

  // Changing a filter goes back to page 1.
  const update = (next) => {
    const p = new URLSearchParams(params);
    Object.entries({ page: '', ...next }).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    setParams(p);
  };

  return (
    <>
      <PageHeader
        title="Hire Academic Writers"
        subtitle="Every writer is verified, holds a Master’s or PhD degree and is rated by students."
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Writers' }]}
      />
      <section className="section">
        <div className="container">
          <form
            className="filter-bar"
            onSubmit={(e) => {
              e.preventDefault();
              update({ q: search.trim() });
            }}
          >
            <label className="filter-search">
              <FaSearch aria-hidden="true" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name or subject" aria-label="Search writers" />
            </label>
            <select value={subject} onChange={(e) => update({ subject: e.target.value })} aria-label="Subject">
              <option value="">All subjects</option>
              {(data?.subjects || []).map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <select value={minRating} onChange={(e) => update({ minRating: e.target.value })} aria-label="Minimum rating">
              <option value="">Any rating</option>
              <option value="4">4 stars and up</option>
              <option value="5">5 stars only</option>
            </select>
            <select value={sort} onChange={(e) => update({ sort: e.target.value === 'rating' ? '' : e.target.value })} aria-label="Sort by">
              <option value="rating">Top rated</option>
              <option value="orders">Most orders</option>
              <option value="name">Name A–Z</option>
            </select>
            <button type="submit" className="btn btn-primary btn-sm">
              Search
            </button>
          </form>

          {loading && !data && <Loader block />}
          {error && <ErrorState error={error} onRetry={reload} />}
          {data && data.items.length === 0 && <EmptyState title="No writers match" text="Try a different subject or rating." />}
          {data && data.items.length > 0 && (
            <>
              <p className="result-count">{data.total} writers found</p>
              <div className="writer-grid">
                {data.items.map((w) => (
                  <article key={w.slug} className="writer-card">
                    <div className="writer-top">
                      <Avatar name={w.name} size={60} />
                      <div>
                        <h3>
                          <Link to={`/writers/${w.slug}`}>{w.name}</Link>
                          <span className="verified">
                            <FaCheckCircle aria-hidden="true" /> Verified
                          </span>
                        </h3>
                        <span className="writer-subject">{w.degree}</span>
                      </div>
                    </div>
                    <p>{w.bio}</p>
                    <div className="writer-meta">
                      <div>
                        <Stars rating={w.rating} />
                        <small>{w.rating} Star Rating</small>
                      </div>
                      <div className="orders">
                        <strong>{w.orders}+</strong>
                        <small>Orders Completed</small>
                      </div>
                    </div>
                    <div className="writer-actions">
                      <Link to={`/writers/${w.slug}`} className="btn btn-outline btn-sm">
                        View Profile
                      </Link>
                      <Link to={`/order?writer=${w.slug}&subject=${encodeURIComponent(w.subject)}`} className="btn btn-accent btn-sm">
                        Hire Writer
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
              <Pagination page={data.page} pages={data.pages} onChange={(p) => update({ page: String(p) })} />
            </>
          )}
        </div>
      </section>
    </>
  );
}
