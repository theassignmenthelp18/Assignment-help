import { useEffect, useState } from 'react';
import { Link, useClientSearchParams } from '../lib/navigation.jsx';
import { FaSearch, FaArrowRight } from 'react-icons/fa';
import api from '../api/index.js';
import useApi from '../hooks/useApi.js';
import usePageTitle from '../hooks/usePageTitle.js';
import { PageHeader, Loader, ErrorState, EmptyState } from '../components/ui.jsx';

const POPULAR = ['Do my assignment', 'Dissertation', 'Nursing', 'Marketing', 'Free samples', 'Referencing'];

export default function SearchPage() {
  const [params, setParams] = useClientSearchParams();
  const q = params.get('q') || '';
  usePageTitle(q ? `Search: ${q}` : 'Search');
  const [input, setInput] = useState(q);
  useEffect(() => setInput(q), [q]);
  const { data, loading, error, reload } = useApi((o) => api.search.query(q, o), [q], { enabled: Boolean(q) });

  const groups = (data?.results || []).reduce((acc, r) => {
    (acc[r.type] = acc[r.type] || []).push(r);
    return acc;
  }, {});

  return (
    <>
      <PageHeader title={q ? `Results for "${q}"` : 'Search'} crumbs={[{ label: 'Home', to: '/' }, { label: 'Search' }]}>
        <form
          className="search-inline"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            if (input.trim()) setParams({ q: input.trim() });
          }}
        >
          <FaSearch aria-hidden="true" />
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Search services, subjects, samples, tools…" aria-label="Search" />
          <button type="submit" className="btn btn-primary btn-sm">
            Search
          </button>
        </form>
      </PageHeader>
      <section className="section">
        <div className="container narrow">
          {!q && (
            <div className="chip-links">
              {POPULAR.map((p) => (
                <Link key={p} to={`/search?q=${encodeURIComponent(p)}`}>
                  {p}
                </Link>
              ))}
            </div>
          )}
          {q && loading && <Loader block />}
          {error && <ErrorState error={error} onRetry={reload} />}
          {data && data.results.length === 0 && <EmptyState title="No results" text="Try fewer or different words." />}
          {Object.entries(groups).map(([type, items]) => (
            <div key={type} className="search-group">
              <h2>
                {type} <span>({items.length})</span>
              </h2>
              <ul>
                {items.map((r) => (
                  <li key={r.url}>
                    <Link to={r.url}>
                      {r.title} <FaArrowRight aria-hidden="true" />
                    </Link>
                    {r.snippet && <p>{r.snippet}</p>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
