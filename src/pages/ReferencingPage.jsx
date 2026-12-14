import { Link } from '../lib/navigation.jsx';
import { FaQuoteRight } from 'react-icons/fa';
import usePageTitle from '../hooks/usePageTitle.js';
import { CITATION_STYLES } from '../lib/citations.js';
import { PageHeader } from '../components/ui.jsx';

export default function ReferencingPage() {
  usePageTitle('Referencing Generator', 'Free APA, MLA, Harvard, Chicago, Oxford, Vancouver and AMA referencing generators and guides.');
  return (
    <>
      <PageHeader
        title="Free Referencing Generator"
        subtitle="Create accurate references and in-text citations in seconds, then learn the rules with our style guides."
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Tools', to: '/tools' }, { label: 'Referencing' }]}
      />
      <section className="section">
        <div className="container card-grid tools-grid">
          {CITATION_STYLES.map((s) => (
            <article key={s.id} className="tool-card">
              <span className="tool-icon">
                <FaQuoteRight aria-hidden="true" />
              </span>
              <h2>{s.name}</h2>
              <p>{s.full}</p>
              <div className="card-actions">
                <Link to={`/${s.id}-referencing-generator`} className="btn btn-accent btn-sm">
                  Generator
                </Link>
                <Link to={`/${s.id}-referencing-guide`} className="btn btn-outline btn-sm">
                  Guide
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
