import { Link } from '../lib/navigation.jsx';
import usePageTitle from '../hooks/usePageTitle.js';
import { readSession } from '../lib/storage.js';
import { PageHeader, EmptyState } from '../components/ui.jsx';
import ToolResult from '../components/ToolResult.jsx';

// /thesis-statement-result: shows the last result from the thesis statement generator.
export default function ThesisResultPage() {
  usePageTitle('Thesis Statement Result');
  const saved = readSession('tool-result:/thesis-statement-result');

  return (
    <>
      <PageHeader
        title="Your Thesis Statements"
        subtitle={saved ? `Topic: ${saved.input.topic} · ${saved.input.position}` : 'Generate a thesis statement to see results here.'}
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Thesis Statement Generator', to: '/thesis-statement-generator' }, { label: 'Result' }]}
      />
      <section className="section">
        <div className="container narrow">
          {saved ? (
            <>
              <ToolResult type="list" result={saved.result} />
              <p>
                <Link to="/thesis-statement-generator" className="btn btn-outline">
                  Generate another
                </Link>
              </p>
            </>
          ) : (
            <EmptyState title="No result yet" action={<Link to="/thesis-statement-generator" className="btn btn-accent btn-sm">Open the generator</Link>} />
          )}
        </div>
      </section>
    </>
  );
}
