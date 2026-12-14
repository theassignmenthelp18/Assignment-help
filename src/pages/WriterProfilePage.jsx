import { useParams } from 'react-router-dom';
import { Link } from '../lib/navigation.jsx';
import { FaCheckCircle, FaGraduationCap, FaUniversity } from 'react-icons/fa';
import api from '../api/index.js';
import useApi from '../hooks/useApi.js';
import usePageTitle from '../hooks/usePageTitle.js';
import { Breadcrumbs, Loader, ErrorState } from '../components/ui.jsx';
import { Stars, Avatar } from '../components/common.jsx';

export default function WriterProfilePage() {
  const { slug } = useParams();
  const { data: w, loading, error, reload } = useApi((o) => api.writers.get(slug, o), [slug]);
  usePageTitle(w ? `${w.name}, ${w.subject} Writer` : 'Writer profile');

  return (
    <section className="section profile-page">
      <div className="container">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Writers', to: '/writers' }, { label: w?.name || 'Profile' }]} />
        {loading && <Loader block />}
        {error && <ErrorState error={error} onRetry={reload} />}
        {w && (
          <div className="profile-grid">
            <div className="profile-card">
              <Avatar name={w.name} size={96} />
              <h1>
                {w.name}{' '}
                <span className="verified">
                  <FaCheckCircle aria-hidden="true" /> Verified
                </span>
              </h1>
              {w.degree && (
                <p className="profile-line">
                  <FaGraduationCap aria-hidden="true" /> {w.degree}
                </p>
              )}
              {w.university && (
                <p className="profile-line">
                  <FaUniversity aria-hidden="true" /> {w.university}
                </p>
              )}
              <div className="profile-rating">
                <Stars rating={w.rating} /> <strong>{Number(w.rating).toFixed(1)}</strong>
              </div>
              <dl className="profile-stats">
                <div>
                  <dt>Orders</dt>
                  <dd>{Number(w.orders).toLocaleString('en-IN')}+</dd>
                </div>
                {w.successRate > 0 && (
                  <div>
                    <dt>Success rate</dt>
                    <dd>{w.successRate}%</dd>
                  </div>
                )}
                {w.experience > 0 && (
                  <div>
                    <dt>Experience</dt>
                    <dd>{w.experience} yrs</dd>
                  </div>
                )}
                {w.responseTime && (
                  <div>
                    <dt>Replies</dt>
                    <dd>{w.responseTime}</dd>
                  </div>
                )}
              </dl>
              <Link to={`/order?writer=${w.slug}&subject=${encodeURIComponent(w.subject)}`} className="btn btn-accent btn-block">
                Hire {w.name.split(' ')[0]}
              </Link>
            </div>

            <div className="profile-main">
              <h2>About {w.name.split(' ')[0]}</h2>
              <p>{w.bio}</p>
              <h2>Subjects</h2>
              <div className="chip-links">
                {w.subjects.map((s) => (
                  <span key={s} className="chip-static">
                    {s}
                  </span>
                ))}
              </div>
              {w.reviews?.length > 0 && (
                <>
                  <h2>Student reviews</h2>
                  <div className="review-list compact">
                    {w.reviews.map((r) => (
                      <figure key={`${r.name}-${r.text.slice(0, 12)}`} className="review-item">
                        <blockquote>{r.text}</blockquote>
                        <figcaption>
                          <Avatar name={r.name} size={36} />
                          <strong>{r.name}</strong>
                          <Stars rating={r.rating} />
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                </>
              )}
              <p>
                {w.joined ? `Member since ${w.joined}. ` : ''}
                <Link to="/writers" className="read-more">
                  See all writers
                </Link>
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
