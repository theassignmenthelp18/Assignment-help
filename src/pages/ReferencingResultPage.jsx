import { useState } from 'react';
import { Link } from '../lib/navigation.jsx';
import { FaTrashAlt } from 'react-icons/fa';
import usePageTitle from '../hooks/usePageTitle.js';
import { readSession, writeSession } from '../lib/storage.js';
import { PageHeader, EmptyState, CopyButton } from '../components/ui.jsx';
import CitationText from '../components/CitationText.jsx';
import { REF_LIST_KEY } from '../lib/citations.js';

// /referencing-result: every reference generated in this visit, grouped by style.
export default function ReferencingResultPage() {
  usePageTitle('Your References');
  const [items, setItems] = useState(() => readSession(REF_LIST_KEY, []));
  const save = (next) => {
    setItems(next);
    writeSession(REF_LIST_KEY, next);
  };
  const groups = items.reduce((acc, item) => {
    (acc[item.styleName] = acc[item.styleName] || []).push(item);
    return acc;
  }, {});

  return (
    <>
      <PageHeader title="Your References" subtitle="References you generated in this visit. Copy them into your reference list." crumbs={[{ label: 'Home', to: '/' }, { label: 'Referencing', to: '/referencing' }, { label: 'Result' }]} />
      <section className="section">
        <div className="container narrow">
          {items.length === 0 ? (
            <EmptyState title="No references yet" text="Generate a reference and it will be saved here." action={<Link to="/referencing" className="btn btn-accent btn-sm">Open a generator</Link>} />
          ) : (
            <>
              {Object.entries(groups).map(([styleName, list]) => (
                <div key={styleName} className="ref-group">
                  <div className="ref-group-head">
                    <h2>{styleName}</h2>
                    <CopyButton text={[...list].sort((a, b) => a.text.localeCompare(b.text)).map((r) => r.text).join('\n')} label="Copy all" />
                  </div>
                  <ul className="ref-list">
                    {list.map((r) => (
                      <li key={r.id}>
                        <p className="citation">
                          <CitationText parts={r.parts} />
                        </p>
                        <button type="button" className="icon-plain" onClick={() => save(items.filter((x) => x.id !== r.id))} aria-label="Remove reference">
                          <FaTrashAlt />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <button type="button" className="btn btn-outline btn-sm" onClick={() => save([])}>
                Clear all
              </button>
            </>
          )}
        </div>
      </section>
    </>
  );
}
