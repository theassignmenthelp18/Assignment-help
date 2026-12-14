import { useEffect, useState } from 'react';
import { Link, useClientSearchParams } from '../lib/navigation.jsx';
import { FaSearch, FaQuestionCircle } from 'react-icons/fa';
import api from '../api/index.js';
import useApi from '../hooks/useApi.js';
import usePageTitle from '../hooks/usePageTitle.js';
import { PageHeader, Loader, ErrorState, EmptyState, Pagination } from '../components/ui.jsx';

export default function AnswersPage() {
  usePageTitle('Answers', 'Expert answers to common academic questions across subjects.');
  const [params, setParams] = useClientSearchParams();
  const q = params.get('q') || '';
  const subject = params.get('subject') || '';
  const page = Number(params.get('page')) || 1;
  const [search, setSearch] = useState(q);
  useEffect(() => setSearch(q), [q]);
  const { data, loading, error, reload } = useApi((o) => api.answers.list({ q, subject, page }, o), [q, subject, page], { keepPrevious: true });

  const update = (next) => {
    const p = new URLSearchParams(params);
    Object.entries({ page: '', ...next }).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    setParams(p);
  };

  return (
    <>
      <PageHeader title="Answers" subtitle="Clear, expert answers to the questions students ask most." crumbs={[{ label: 'Home', to: '/' }, { label: 'Answers' }]}>
        <form
          className="search-inline"
          onSubmit={(e) => {
            e.preventDefault();
            update({ q: search.trim() });
          }}
        >
          <FaSearch aria-hidden="true" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search a question" aria-label="Search answers" />
          <button type="submit" className="btn btn-primary btn-sm">
            Search
          </button>
        </form>
      </PageHeader>
      <section className="section">
        <div className="container">
          {data && (
            <div className="chip-links filter-chips">
              <button type="button" className={!subject ? 'active' : ''} onClick={() => update({ subject: '' })}>
                All
              </button>
              {data.subjects.map((s) => (
                <button key={s} type="button" className={subject === s ? 'active' : ''} onClick={() => update({ subject: s })}>
                  {s}
                </button>
              ))}
            </div>
          )}
          {loading && !data && <Loader block />}
          {error && <ErrorState error={error} onRetry={reload} />}
          {data && data.items.length === 0 && <EmptyState title="No answers found" text="Try different words, or ask an expert directly." action={<Link to="/order" className="btn btn-accent btn-sm">Ask an expert</Link>} />}
          {data && data.items.length > 0 && (
            <>
              <ul className="answer-list">
                {data.items.map((a) => (
                  <li key={a.slug}>
                    <FaQuestionCircle aria-hidden="true" />
                    <div>
                      <Link to={`/answers/${a.slug}`}>{a.question}</Link>
                      <span className="tag">{a.subject}</span>
                      <p>{a.excerpt}</p>
                    </div>
                  </li>
                ))}
              </ul>
              <Pagination page={data.page} pages={data.pages} onChange={(p) => update({ page: String(p) })} />
            </>
          )}
        </div>
      </section>
    </>
  );
}
