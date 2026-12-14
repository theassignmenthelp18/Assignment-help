import { Link } from '../lib/navigation.jsx';
import { FaSyncAlt, FaSearchPlus, FaKeyboard, FaSpellCheck, FaLightbulb, FaListOl, FaQuoteRight, FaArrowRight } from 'react-icons/fa';
import usePageTitle from '../hooks/usePageTitle.js';
import { TOOLS } from '../data/tools.js';
import { PageHeader } from '../components/ui.jsx';

const ICONS = { para: FaSyncAlt, plag: FaSearchPlus, essay: FaKeyboard, grammar: FaSpellCheck, thesis: FaLightbulb, diss: FaListOl };

export default function ToolsIndexPage() {
  usePageTitle('Free Academic Tools', 'Free paraphrasing, grammar, plagiarism, essay and referencing tools for students.');
  return (
    <>
      <PageHeader title="Free Academic Tools" subtitle="Smart tools to make your writing easier. Free, with no sign-up needed." crumbs={[{ label: 'Home', to: '/' }, { label: 'Tools' }]} />
      <section className="section">
        <div className="container card-grid tools-grid">
          {[...TOOLS, { slug: 'referencing', name: 'Referencing Generator', intro: 'Cite sources in APA, MLA, Harvard, Chicago, Oxford, Vancouver and AMA.', icon: 'ref' }].map((t) => {
            const Icon = ICONS[t.icon] || FaQuoteRight;
            return (
              <Link key={t.slug} to={`/${t.slug}`} className="tool-card tool-link">
                <span className="tool-icon">
                  <Icon aria-hidden="true" />
                </span>
                <h2>{t.name}</h2>
                <p>{t.intro}</p>
                <span className="read-more">
                  Open tool <FaArrowRight aria-hidden="true" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>
    </>
  );
}
