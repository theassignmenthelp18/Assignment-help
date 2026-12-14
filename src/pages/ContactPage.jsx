import { useState } from 'react';
import { FaPhoneAlt, FaWhatsapp, FaEnvelope, FaClock } from 'react-icons/fa';
import api from '../api/index.js';
import { errorMessage } from '../api/errors.js';
import useApi from '../hooks/useApi.js';
import usePageTitle from '../hooks/usePageTitle.js';
import { contact } from '../data/siteData.js';
import { PageHeader, Field, Alert } from '../components/ui.jsx';

const EMPTY = { name: '', email: '', phone: '', subject: '', message: '', captchaAnswer: '' };

export default function ContactPage() {
  usePageTitle('Contact Us');
  const [form, setForm] = useState(EMPTY);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState(null); // { tone, text }
  const captcha = useApi((o) => api.meta.captcha(o), []);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setSending(true);
    setResult(null);
    try {
      const res = await api.contact.send({ ...form, captchaToken: captcha.data?.token });
      setResult({ tone: 'success', text: res.message });
      setForm(EMPTY);
    } catch (error) {
      setResult({ tone: 'error', text: errorMessage(error) });
    } finally {
      setSending(false);
      captcha.reload(); // every check is single-use
    }
  };

  return (
    <>
      <PageHeader title="Contact Us" subtitle="Questions about an order, prices or our services? We reply within a few hours, 24/7." crumbs={[{ label: 'Home', to: '/' }, { label: 'Contact Us' }]} />
      <section className="section">
        <div className="container contact-grid">
          <div className="contact-cards">
            <a href={contact.phoneHref} className="contact-card">
              <FaPhoneAlt aria-hidden="true" />
              <div>
                <strong>Call us</strong>
                <span>{contact.phone}</span>
              </div>
            </a>
            <a href={contact.whatsappHref} target="_blank" rel="noreferrer" className="contact-card">
              <FaWhatsapp className="icon-whatsapp" aria-hidden="true" />
              <div>
                <strong>WhatsApp</strong>
                <span>{contact.phone}</span>
              </div>
            </a>
            <a href={`mailto:${contact.email}`} className="contact-card">
              <FaEnvelope aria-hidden="true" />
              <div>
                <strong>Email</strong>
                <span>{contact.email}</span>
              </div>
            </a>
            <div className="contact-card">
              <FaClock aria-hidden="true" />
              <div>
                <strong>Opening hours</strong>
                <span>24 hours a day, 7 days a week</span>
              </div>
            </div>
          </div>

          <form className="form-card" onSubmit={submit} noValidate>
            <h2>Send us a message</h2>
            {result && <Alert tone={result.tone}>{result.text}</Alert>}
            <div className="form-row">
              <Field label="Your name" htmlFor="c-name">
                <input id="c-name" className="form-control" value={form.name} onChange={set('name')} required autoComplete="name" />
              </Field>
              <Field label="Email" htmlFor="c-email">
                <input id="c-email" type="email" className="form-control" value={form.email} onChange={set('email')} required autoComplete="email" />
              </Field>
            </div>
            <div className="form-row">
              <Field label="Phone (optional)" htmlFor="c-phone">
                <input id="c-phone" type="tel" className="form-control" value={form.phone} onChange={set('phone')} autoComplete="tel" />
              </Field>
              <Field label="Subject" htmlFor="c-subject">
                <input id="c-subject" className="form-control" value={form.subject} onChange={set('subject')} placeholder="e.g. Question about my order" />
              </Field>
            </div>
            <Field label="Message" htmlFor="c-message">
              <textarea id="c-message" className="form-control" rows={5} value={form.message} onChange={set('message')} required />
            </Field>
            <Field label={captcha.data ? `Security check: ${captcha.data.question}` : 'Security check'} htmlFor="c-captcha">
              <input id="c-captcha" className="form-control" inputMode="numeric" value={form.captchaAnswer} onChange={set('captchaAnswer')} required disabled={!captcha.data} />
            </Field>
            <button type="submit" className="btn btn-accent btn-block" disabled={sending || !captcha.data}>
              {sending ? 'Sending…' : 'Send message'}
            </button>
          </form>
        </div>
      </section>
    </>
  );
}
