import { useParams } from 'react-router-dom';
import { Link } from '../lib/navigation.jsx';
import { FaCalendarAlt, FaRegClock, FaEye } from 'react-icons/fa';
import api from '../api/index.js';
import useApi from '../hooks/useApi.js';
import usePageTitle from '../hooks/usePageTitle.js';
import { Breadcrumbs, Loader, ErrorState } from '../components/ui.jsx';

// /blog/:slug and /blog/:category/:slug (the original uses both).
export default function BlogPostPage() {
  const { category, slug } = useParams();
  const path = category ? `${category}/${slug}` : slug;
  const { data: post, loading, error, reload } = useApi((o) => api.blogs.get(path, o), [path]);
  usePageTitle(post?.title || 'Blog', post?.excerpt);

  return (
    <section className="section">
      <div className="container">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Blog', to: '/blog' }, { label: post?.tag || 'Article' }]} />
        {loading && <Loader block />}
        {error && <ErrorState error={error} onRetry={reload} />}
        {post && (
          <div className="content-with-aside">
            <article className="prose blog-post">
              <span className="tag">{post.tag}</span>
              <h1 className="detail-title">{post.title}</h1>
              <div className="blog-meta">
                <span>
                  <FaCalendarAlt aria-hidden="true" /> {post.date}
                </span>
                <span>
                  <FaRegClock aria-hidden="true" /> {post.read} read
                </span>
                <span>
                  <FaEye aria-hidden="true" /> {post.views.toLocaleString('en-GB')} views
                </span>
              </div>
              <img className="post-cover" src={post.image} alt="" width="1200" height="600" decoding="async" />
              <p className="post-lead">{post.excerpt}</p>
              {post.sections.map((s) => (
                <section key={s.h}>
                  <h2>{s.h}</h2>
                  {s.p && <p>{s.p}</p>}
                  {s.list && (
                    <ul>
                      {s.list.map((li) => (
                        <li key={li}>{li}</li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}
              <div className="post-cta">
                <strong>Need help with your own work?</strong>
                <p>Our experts can help you plan, write and edit it, with 25% off your first order.</p>
                <Link to="/order" className="btn btn-accent">
                  Get expert help
                </Link>
              </div>
            </article>
            <aside className="svc-aside">
              <div className="aside-card">
                <h3>Related articles</h3>
                <ul className="link-list">
                  {post.related.map((r) => (
                    <li key={r.slug}>
                      <Link to={`/blog/${r.slug}`}>{r.title}</Link>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="aside-card aside-cta">
                <h3>Free writing tools</h3>
                <ul className="link-list">
                  <li>
                    <Link to="/plagiarism-checker">Plagiarism Checker</Link>
                  </li>
                  <li>
                    <Link to="/grammar-checker">Grammar Checker</Link>
                  </li>
                  <li>
                    <Link to="/referencing">Referencing Generator</Link>
                  </li>
                </ul>
              </div>
            </aside>
          </div>
        )}
      </div>
    </section>
  );
}
