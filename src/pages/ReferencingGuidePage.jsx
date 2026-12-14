import { Link } from '../lib/navigation.jsx';
import usePageTitle from '../hooks/usePageTitle.js';
import { CITATION_STYLES, SOURCE_TYPES, SAMPLE_SOURCES, formatCitation } from '../lib/citations.js';
import { STYLE_GUIDES } from '../data/referencingGuides.js';
import { PageHeader, CopyButton } from '../components/ui.jsx';
import CitationText from '../components/CitationText.jsx';

export default function ReferencingGuidePage({ styleId }) {
  const style = CITATION_STYLES.find((s) => s.id === styleId);
  const guide = STYLE_GUIDES[style.id];
  usePageTitle(`${style.name} Referencing Guide`, guide.about);

  return (
    <>
      <PageHeader
        title={`${style.name} Referencing Guide`}
        subtitle={guide.about}
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Referencing', to: '/referencing' }, { label: `${style.name} Guide` }]}
      />
      <section className="section">
        <div className="container content-with-aside">
          <article className="prose">
            <h2>In-text citations</h2>
            <ul>
              {guide.inText.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
            <h2>Reference list</h2>
            <ul>
              {guide.list.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
            <h2>Examples</h2>
            {SOURCE_TYPES.map((t) => {
              const example = formatCitation(style.id, t.id, SAMPLE_SOURCES[t.id]);
              return (
                <div key={t.id} className="example-card">
                  <h3>{t.label}</h3>
                  <p className="citation">
                    <CitationText parts={example.parts} />
                  </p>
                  <p className="muted">
                    In text: <CitationText parts={example.inTextParts} />
                  </p>
                  <CopyButton text={example.text} label="Copy example" />
                </div>
              );
            })}
          </article>
          <aside className="svc-aside">
            <div className="aside-card aside-cta">
              <h3>{style.name} generator</h3>
              <p>Create {style.name} references automatically.</p>
              <Link to={`/${style.id}-referencing-generator`} className="btn btn-accent btn-block">
                Open generator
              </Link>
            </div>
            <div className="aside-card">
              <h3>Other styles</h3>
              <ul className="link-list">
                {CITATION_STYLES.filter((s) => s.id !== style.id).map((s) => (
                  <li key={s.id}>
                    <Link to={`/${s.id}-referencing-guide`}>{s.name} guide</Link>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
