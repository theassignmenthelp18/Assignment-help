import { useState } from 'react';
import { Link } from '../lib/navigation.jsx';

import { FaCheckCircle, FaPaperclip } from 'react-icons/fa';
import api from '../api/index.js';
import useApi from '../hooks/useApi.js';
import { errorMessage } from '../api/errors.js';
import { calculator } from '../data/siteData.js';
import { SectionHeading, Stars, Avatar, Modal } from './common.jsx';
import Carousel from './Carousel.jsx';

// Quick "hire this writer" request: POST /writers/:slug/hire
function HireModal({ writer, onClose }) {
  const [form, setForm] = useState({ service: '', details: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState('');
  const slug = writer?.slug || '';

  const close = () => {
    setSent('');
    setError('');
    setForm({ service: '', details: '' });
    onClose();
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await api.writers.hire(slug, form);
      setSent(res.message);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={!!writer} onClose={close} title="Professional Assignment Writers">
      {writer && !sent && (
        <form className="modal-form" onSubmit={submit}>
          <p className="muted">Choose a writer for your task among hundreds of professionals.</p>
          <div className="selected-writer">
            <Avatar name={writer.name} size={44} />
            <div>
              <strong>{writer.name}</strong>
              <span>{writer.subject}</span>
            </div>
          </div>
          <label>
            Service{' '}
            <select required value={form.service} onChange={(e) => setForm((f) => ({ ...f, service: e.target.value }))}>
              <option value="" disabled>
                Select Services
              </option>
              {calculator.services.map((s) => (
                <option key={s.label}>{s.label}</option>
              ))}
            </select>
          </label>
          <label>
            Task details{' '}
            <textarea
              rows={3}
              placeholder="Describe your task, word count and deadline"
              required
              value={form.details}
              onChange={(e) => setForm((f) => ({ ...f, details: e.target.value }))}
            />
          </label>
          {error && <p className="form-error">{error}</p>}
          <button type="submit" className="btn btn-accent btn-block" disabled={busy}>
            {busy ? 'Sending…' : 'Send request'}
          </button>
          <Link
            to={`/order?writer=${slug}&subject=${encodeURIComponent(writer.subject)}${form.service ? `&service=${encodeURIComponent(form.service)}` : ''}`}
            className="attach"
            onClick={close}
          >
            <FaPaperclip /> Have files? Place a full order with {writer.name.split(' ')[0]}
          </Link>
        </form>
      )}
      {sent && (
        <div className="modal-success">
          <FaCheckCircle />
          <p>{sent}</p>
          <button type="button" className="btn btn-primary" onClick={close}>
            Close
          </button>
        </div>
      )}
    </Modal>
  );
}

// The writers marked "Show on the homepage" in the staff panel.
export default function Writers() {
  const [hiring, setHiring] = useState(null);
  const { data } = useApi((opts) => api.writers.list({ featured: 1 }, opts), []);
  const featured = data?.items || [];
  if (!featured.length) return null;

  return (
    <section className="section writers" id="hire-writers">
      <div className="container">
        <SectionHeading
          title="Choose from the Most Qualified Academic Writers!"
          subtitle="Hand-picked Ph.D. and Master's degree holders from top India universities."
        />

        <Carousel
          label="Academic writers"
          perView={{ 0: 1, 640: 2, 1000: 3, 1400: 4 }}
          autoplay={3500}
          className="reveal"
        >
          {featured.map((w) => (
            <article key={w.slug} className="writer-card">
              <div className="writer-top">
                <Avatar name={w.name} size={64} />
                <div>
                  <h3>
                    {w.name}
                    <span className="verified">
                      <FaCheckCircle /> Verified
                    </span>
                  </h3>
                  <span className="writer-subject">{w.subject}</span>
                </div>
              </div>
              <p>{w.bio}</p>
              <div className="writer-meta">
                <div>
                  <Stars rating={w.rating} />
                  <small>{w.rating} Star Rating</small>
                </div>
                <div className="orders">
                  <strong>{Number(w.orders).toLocaleString('en-IN')}+</strong>
                  <small>Order Completed</small>
                </div>
              </div>
              <div className="writer-actions">
                <Link to={`/writers/${w.slug}`} className="btn btn-outline btn-sm">
                  About Writer
                </Link>
                <button type="button" className="btn btn-accent btn-sm" onClick={() => setHiring(w)}>
                  Hire Writer
                </button>
              </div>
            </article>
          ))}
        </Carousel>

        <div className="center">
          <Link to="/writers" className="btn btn-primary">
            View All Writers
          </Link>
        </div>
      </div>
      <HireModal writer={hiring} onClose={() => setHiring(null)} />
    </section>
  );
}
