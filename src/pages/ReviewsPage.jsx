import { useState } from 'react';
import { useClientSearchParams } from '../lib/navigation.jsx';
import { FaStar, FaMapMarkerAlt, FaQuoteLeft } from 'react-icons/fa';
import api from '../api/index.js';
import { errorMessage } from '../api/errors.js';
import useApi from '../hooks/useApi.js';
import usePageTitle from '../hooks/usePageTitle.js';
import { PageHeader, Loader, ErrorState, EmptyState, Pagination, Alert, Field, StarInput } from '../components/ui.jsx';
import { Stars, Avatar } from '../components/common.jsx';

function ReviewForm() {
  const [form, setForm] = useState({ name: '', rating: 0, text: '' });
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    setSending(true);
    setResult(null);
    try {
      const res = await api.reviews.create(form);
      setResult({ tone: 'success', text: res.message });
      setForm({ name: '', rating: 0, text: '' });
    } catch (error) {
      setResult({ tone: 'error', text: errorMessage(error) });
    } finally {
      setSending(false);
    }
  };

  return (
    <form className="form-card" onSubmit={submit} noValidate>
      <h2>Write a review</h2>
      {result && <Alert tone={result.tone}>{result.text}</Alert>}
      <Field label="Your name" htmlFor="r-name">
        <input id="r-name" className="form-control" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required />
      </Field>
      <Field label="Your rating">
        <StarInput value={form.rating} onChange={(rating) => setForm((f) => ({ ...f, rating }))} />
      </Field>
      <Field label="Your review" htmlFor="r-text" hint="At least 20 characters.">
        <textarea id="r-text" className="form-control" rows={4} value={form.text} onChange={(e) => setForm((f) => ({ ...f, text: e.target.value }))} required />
      </Field>
      <button type="submit" className="btn btn-accent btn-block" disabled={sending}>
        {sending ? 'Sending…' : 'Submit review'}
      </button>
    </form>
  );
}

export default function ReviewsPage() {
  usePageTitle('Student Reviews', 'Read verified reviews from students who used Assignment Help.');
  const [params, setParams] = useClientSearchParams();
  const page = Number(params.get('page')) || 1;
  const rating = params.get('rating') || '';
  const summary = useApi((o) => api.reviews.summary(o), []);
  const list = useApi((o) => api.reviews.list({ page, rating }, o), [page, rating], { keepPrevious: true });

  const update = (next) => {
    const p = new URLSearchParams(params);
    Object.entries(next).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    setParams(p);
  };

  return (
    <>
      <PageHeader title="Student Reviews" subtitle="Honest feedback from students across India and around the world." crumbs={[{ label: 'Home', to: '/' }, { label: 'Reviews' }]} />
      <section className="section">
        <div className="container reviews-layout">
          <aside className="reviews-side">
            {summary.data && summary.data.total > 0 && (
              <div className="rating-summary">
                <strong className="rating-big">{summary.data.average.toFixed(1)}</strong>
                <Stars rating={Math.round(summary.data.average)} />
                <span>{summary.data.total} reviews</span>
                <ul className="rating-bars">
                  {summary.data.distribution.map((d) => (
                    <li key={d.stars}>
                      <button type="button" className={rating === String(d.stars) ? 'active' : ''} onClick={() => update({ rating: rating === String(d.stars) ? '' : String(d.stars), page: '' })}>
                        {d.stars} <FaStar aria-hidden="true" />
                        <span className="bar">
                          <span style={{ width: `${(d.count / summary.data.total) * 100}%` }} />
                        </span>
                        {d.count}
                      </button>
                    </li>
                  ))}
                </ul>
                {rating && (
                  <button type="button" className="link-btn" onClick={() => update({ rating: '', page: '' })}>
                    Show all ratings
                  </button>
                )}
              </div>
            )}
            <ReviewForm />
          </aside>

          <div>
            {list.loading && !list.data && <Loader block />}
            {list.error && <ErrorState error={list.error} onRetry={list.reload} />}
            {list.data && list.data.total === 0 && (
              <EmptyState title="No reviews yet" text="Reviews from students appear here after a quick check. Ordered with us? Tell others how it went." />
            )}
            {list.data && list.data.total > 0 && (
              <>
                <div className="review-list">
                  {list.data.items.map((r) => (
                    <figure key={r.id} className="review-item">
                      <FaQuoteLeft className="review-quote" aria-hidden="true" />
                      <blockquote>{r.text}</blockquote>
                      <figcaption>
                        <Avatar name={r.name} size={42} />
                        <div>
                          <strong>{r.name}</strong>
                          <span className="loc">
                            <FaMapMarkerAlt aria-hidden="true" /> {r.location} · {r.date}
                          </span>
                        </div>
                        <Stars rating={r.rating} />
                      </figcaption>
                    </figure>
                  ))}
                </div>
                <Pagination page={list.data.page} pages={list.data.pages} onChange={(p) => update({ page: String(p) })} />
              </>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
