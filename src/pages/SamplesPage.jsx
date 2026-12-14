import { useEffect, useState } from 'react';
import { Link, useClientSearchParams } from '../lib/navigation.jsx';
import { FaFilePdf, FaDownload, FaSearch } from 'react-icons/fa';
import api from '../api/index.js';
import useApi from '../hooks/useApi.js';
import usePageTitle from '../hooks/usePageTitle.js';
import { PageHeader, Loader, ErrorState, EmptyState, Pagination } from '../components/ui.jsx';

export default function SamplesPage() {
  usePageTitle('Free Samples', 'Free assignment, essay, dissertation and case study samples written by our experts.');
  const [params, setParams] = useClientSearchParams();
  const q = params.get('q') || '';
  const type = params.get('type') || '';
  const subject = params.get('subject') || '';
  const page = Number(params.get('page')) || 1;
  const [search, setSearch] = useState(q);
  useEffect(() => setSearch(q), [q]);

  const { data, loading, error, reload } = useApi((o) => api.samples.list({ q, type, subject, page }, o), [q, type, subject, page], { keepPrevious: true });

  const update = (next) => {
    const p = new URLSearchParams(params);
    Object.entries({ page: '', ...next }).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    setParams(p);
  };

  return (
    <>
      <PageHeader title="Free Samples" subtitle="See the quality of our work. Read any sample online; log in to download the full file." crumbs={[{ label: 'Home', to: '/' }, { label: 'Free Samples' }]} />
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
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search samples" aria-label="Search samples" />
            </label>
            <select value={type} onChange={(e) => update({ type: e.target.value })} aria-label="Type">
              <option value="">All types</option>
              {(data?.filters.types || []).map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            <select value={subject} onChange={(e) => update({ subject: e.target.value })} aria-label="Subject">
              <option value="">All subjects</option>
              {(data?.filters.subjects || []).map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <button type="submit" className="btn btn-primary btn-sm">
              Search
            </button>
          </form>

          {loading && !data && <Loader block />}
          {error && <ErrorState error={error} onRetry={reload} />}
          {data && data.items.length === 0 && <EmptyState title="No samples found" text="Try another type or subject." />}
          {data && data.items.length > 0 && (
            <>
              <p className="result-count">{data.total} samples</p>
              <div className="card-grid three">
                {data.items.map((s) => (
                  <article key={s.slug} className="sample-card">
                    <div className="sample-head">
                      <FaFilePdf aria-hidden="true" />
                      <div>
                        <h3>
                          <Link to={`/free-samples/${s.slug}`}>{s.title}</Link>
                        </h3>
                        <span>
                          {s.type} · {s.level}
                        </span>
                      </div>
                    </div>
                    <dl className="sample-meta">
                      <div>
                        <dt>Pages</dt>
                        <dd>{s.pages}</dd>
                      </div>
                      <div>
                        <dt>Words</dt>
                        <dd>{s.words.toLocaleString('en-GB')}</dd>
                      </div>
                      <div>
                        <dt>Downloads</dt>
                        <dd>
                          <FaDownload aria-hidden="true" /> {s.downloads.toLocaleString('en-GB')}
                        </dd>
                      </div>
                    </dl>
                    <Link to={`/free-samples/${s.slug}`} className="btn btn-outline btn-block btn-sm">
                      View Full Sample
                    </Link>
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
