import { useState } from 'react';
import { Link, goTo } from '../lib/navigation.jsx';
import { FaSearch } from 'react-icons/fa';
import usePageTitle from '../hooks/usePageTitle.js';

const POPULAR = [
  ['Do My Assignment', '/do-my-assignment'],
  ['Essay Writing Help', '/essay-writing-help-uk'],
  ['Dissertation Help', '/dissertation-help'],
  ['Free Samples', '/free-samples'],
  ['Pricing', '/pricing'],
  ['Sitemap', '/sitemap'],
];

export default function NotFoundPage() {
  usePageTitle('Page not found');
  const [q, setQ] = useState('');
  return (
    <section className="section not-found" data-not-found="">
      <div className="container not-found-inner">
        <p className="not-found-code">404</p>
        <h1>We couldn't find that page</h1>
        <p>The link may be old, or the page may have moved. Try searching instead.</p>
        <form
          className="search-inline"
          onSubmit={(e) => {
            e.preventDefault();
            if (q.trim()) goTo(`/search?q=${encodeURIComponent(q.trim())}`);
          }}
        >
          <FaSearch aria-hidden="true" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search services, subjects, tools…" aria-label="Search" />
          <button type="submit" className="btn btn-primary btn-sm">
            Search
          </button>
        </form>
        <div className="chip-links">
          {POPULAR.map(([label, to]) => (
            <Link key={to} to={to}>
              {label}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
