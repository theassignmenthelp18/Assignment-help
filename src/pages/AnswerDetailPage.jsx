import { useParams } from 'react-router-dom';
import { Link } from '../lib/navigation.jsx';
import { FaQuestionCircle } from 'react-icons/fa';
import api from '../api/index.js';
import useApi from '../hooks/useApi.js';
import usePageTitle from '../hooks/usePageTitle.js';
import { Breadcrumbs, Loader, ErrorState } from '../components/ui.jsx';

export default function AnswerDetailPage() {
  const { slug } = useParams();
  const { data: a, loading, error, reload } = useApi((o) => api.answers.get(slug, o), [slug]);
  usePageTitle(a?.question || 'Answer');

  return (
    <section className="section">
      <div className="container">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Answers', to: '/answers' }, { label: a?.subject || 'Answer' }]} />
        {loading && <Loader block />}
        {error && <ErrorState error={error} onRetry={reload} />}
        {a && (
          <div className="content-with-aside">
            <article className="prose">
              <span className="tag">{a.subject}</span>
              <h1 className="detail-title">{a.question}</h1>
              <div className="answer-box">
                <h2>Expert answer</h2>
                {a.answer.map((p) => (
                  <p key={p.slice(0, 30)}>{p}</p>
                ))}
              </div>
            </article>
            <aside className="svc-aside">
              <div className="aside-card aside-cta">
                <h3>Need a detailed answer?</h3>
                <p>Get step-by-step help from a {a.subject} expert.</p>
                <Link to={`/order?subject=${encodeURIComponent(a.subject)}`} className="btn btn-accent btn-block">
                  Ask an expert
                </Link>
              </div>
              <div className="aside-card">
                <h3>More answers</h3>
                <ul className="link-list">
                  {a.related.map((r) => (
                    <li key={r.slug}>
                      <FaQuestionCircle aria-hidden="true" /> <Link to={`/answers/${r.slug}`}>{r.question}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          </div>
        )}
      </div>
    </section>
  );
}
