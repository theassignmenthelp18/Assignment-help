import { useMemo, useState } from 'react';
import { Link } from '../lib/navigation.jsx';
import { FaSearch, FaArrowRight } from 'react-icons/fa';
import usePageTitle from '../hooks/usePageTitle.js';
import { hubEntries, KIND_INFO, US_PAGES } from '../data/routes.js';
import { PageHeader, EmptyState } from '../components/ui.jsx';
import JoinBand from '../components/JoinBand.jsx';

const SUBTITLES = {
  city: 'Expert assignment help for students in every major India city.',
  country: 'Assignment help for students studying around the world.',
  subject: 'Choose your subject to see how our specialists can help.',
  all: 'Every academic writing service we offer, in one place.',
};

// Lists pages of one family (subjects, cities, countries, or everything).
export default function HubPage({ entry }) {
  usePageTitle(entry.title);
  const [query, setQuery] = useState('');
  const filter = entry.topic;
  const items = useMemo(() => hubEntries(filter), [filter]);
  const shown = query ? items.filter((i) => i.title.toLowerCase().includes(query.trim().toLowerCase())) : items;

  // "All services" groups pages by type; other hubs show one grid.
  const groups =
    filter === 'all'
      ? Object.entries(
          shown.reduce((acc, p) => {
            (acc[p.kind] = acc[p.kind] || []).push(p);
            return acc;
          }, {})
        )
      : [[null, shown]];

  return (
    <>
      <PageHeader
        title={entry.title}
        subtitle={SUBTITLES[filter.split(':')[0]] || SUBTITLES.subject}
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Services', to: '/services' }, { label: entry.title }]}
      >
        <label className="hub-search">
          <FaSearch aria-hidden="true" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Search ${items.length} pages…`} aria-label="Search pages" />
        </label>
      </PageHeader>

      <section className="section">
        <div className="container">
          {shown.length === 0 && <EmptyState title="No matching pages" text="Try a different search term." />}
          {groups.map(([kind, list]) => (
            <div key={kind || 'all'} className="hub-group">
              {kind && (
                <h2 className="hub-group-title">
                  {KIND_INFO[kind]?.label || kind} <span>({list.length})</span>
                </h2>
              )}
              <ul className="hub-grid">
                {list.map((p) => (
                  <li key={p.slug}>
                    <Link to={`/${p.slug}`}>
                      {p.title} <FaArrowRight aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {filter === 'country' && (
            <div className="hub-group">
              <h2 className="hub-group-title">
                US services <span>({US_PAGES.length})</span>
              </h2>
              <ul className="hub-grid">
                {US_PAGES.map((p) => (
                  <li key={p.slug}>
                    <Link to={`/us/${p.slug}`}>
                      {p.title} <FaArrowRight aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>
      <JoinBand />
    </>
  );
}
