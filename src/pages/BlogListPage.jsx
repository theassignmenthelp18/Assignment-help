import { useEffect, useState } from 'react';
import { Link, useClientSearchParams } from '../lib/navigation.jsx';
import { FaCalendarAlt, FaRegClock, FaEye, FaArrowRight, FaSearch } from 'react-icons/fa';
import api from '../api/index.js';
import useApi from '../hooks/useApi.js';
import usePageTitle from '../hooks/usePageTitle.js';
import { PageHeader, Loader, ErrorState, EmptyState, Pagination } from '../components/ui.jsx';

export default function BlogListPage() {
  usePageTitle('Blog', 'Study tips, topic ideas and writing guides from our academic experts.');
  const [params, setParams] = useClientSearchParams();
  const q = params.get('q') || '';
  const category = params.get('category') || '';
  const page = Number(params.get('page')) || 1;
  const [search, setSearch] = useState(q);
  useEffect(() => setSearch(q), [q]);
  const { data, loading, error, reload } = useApi((o) => api.blogs.list({ q, category, page }, o), [q, category, page], { keepPrevious: true });

  const update = (next) => {
    const p = new URLSearchParams(params);
    Object.entries({ page: '', ...next }).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    setParams(p);
  };

  return (
    <>
      <PageHeader title="Blog" subtitle="Topic ideas, writing guides and study tips from our academic experts." crumbs={[{ label: 'Home', to: '/' }, { label: 'Blog' }]}>
        <form
          className="search-inline"
          onSubmit={(e) => {
            e.preventDefault();
            update({ q: search.trim() });
          }}
        >
          <FaSearch aria-hidden="true" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search articles" aria-label="Search articles" />
          <button type="submit" className="btn btn-primary btn-sm">
            Search
          </button>
        </form>
      </PageHeader>
      <section className="section">
        <div className="container">
          {data && (
            <div className="chip-links filter-chips">
              <button type="button" className={!category ? 'active' : ''} onClick={() => update({ category: '' })}>
                All
              </button>
              {data.categories.map((c) => (
                <button key={c} type="button" className={category === c ? 'active' : ''} onClick={() => update({ category: c })}>
                  {c}
                </button>
              ))}
            </div>
          )}
          {loading && !data && <Loader block />}
          {error && <ErrorState error={error} onRetry={reload} />}
          {data && data.items.length === 0 && <EmptyState title="No articles found" text="Try another search or category." />}
          {data && data.items.length > 0 && (
            <>
              <div className="blog-grid blog-index">
                {data.items.map((b, i) => (
                  <article key={b.slug} className={`blog-card${i === 0 && page === 1 ? ' featured' : ''}`}>
                    <Link to={`/blog/${b.slug}`} className="blog-thumb" tabIndex={-1} aria-hidden="true">
                      <img src={b.image} alt="" width="700" height="467" loading="lazy" decoding="async" />
                      <span className="blog-tag">{b.tag}</span>
                    </Link>
                    <div className="blog-body">
                      <div className="blog-meta">
                        <span>
                          <FaCalendarAlt aria-hidden="true" /> {b.date}
                        </span>
                        <span>
                          <FaRegClock aria-hidden="true" /> {b.read}
                        </span>
                        <span>
                          <FaEye aria-hidden="true" /> {b.views.toLocaleString('en-GB')}
                        </span>
                      </div>
                      <h3>
                        <Link to={`/blog/${b.slug}`}>{b.title}</Link>
                      </h3>
                      <Link to={`/blog/${b.slug}`} className="read-more">
                        Read More <FaArrowRight aria-hidden="true" />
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
