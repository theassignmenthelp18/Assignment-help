import { useEffect, useMemo, useState } from 'react';
import { Link } from '../lib/navigation.jsx';
import api from '../api/index.js';
import { calculator, modules } from '../data/siteData.js';
import { quotePrice, WORDS_PER_PAGE } from '../lib/pricing.js';
import {
  DEADLINE_TIMES,
  addDaysDate,
  maxDeadlineDate,
  toDateInput,
  urgencyFromDeadline,
} from '../lib/deadline.js';
import { writeSession } from '../lib/storage.js';
import { CountryCodeSelect } from './ui.jsx';

const formatINR = (n) => n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/*
 * Instant price estimate. The local rules (lib/pricing.js) answer immediately and the
 * server quote (POST /price/calculate, original: api/price_calculateNew) replaces it.
 * "Order Now" carries the choices to the order form.
 */
export default function PriceCalculator({ onMoreDiscounts, defaultService = '', defaultSubject = '', variant = 'calculator' }) {
  const [service, setService] = useState(variant === 'request' ? '' : defaultService);
  const [subject, setSubject] = useState(variant === 'request' ? '' : defaultSubject);
  const [pages, setPages] = useState('');
  const [urgency, setUrgency] = useState('');
  const [deadlineDate, setDeadlineDate] = useState(() => addDaysDate(7));
  const [deadlineTime, setDeadlineTime] = useState('22:00');
  const [email, setEmail] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [phone, setPhone] = useState('');
  const [consented, setConsented] = useState(false);
  const serviceGroups = [
    { label: 'Writing', service: 'Assignment Help' },
    { label: 'Technical', service: 'Coursework Help' },
    { label: 'Online Class', service: 'Homework Help' },
  ];
  const activeGroup = serviceGroups.find((group) => group.service === service)?.label;

  const local = useMemo(() => variant === 'request' ? null : quotePrice({ service, pages: pages || 1, urgency: urgency || '10 Days' }), [variant, service, pages, urgency]);
  const [server, setServer] = useState(null);

  useEffect(() => {
    setServer(null);
    if (variant === 'request' || !service) return undefined;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      api.pricing
        .calculate({ service, subject, pages: Number(pages) || 1, urgency: urgency || '10 Days' }, { signal: controller.signal })
        .then((quote) => {
          if (!controller.signal.aborted) setServer(quote);
        })
        .catch(() => {}); // keep the local estimate
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [variant, service, subject, pages, urgency]);

  const subjects = subject && !modules.includes(subject) ? [subject, ...modules] : modules;

  const requestUrgency = variant === 'request' ? urgencyFromDeadline(deadlineDate, deadlineTime) : urgency;

  const orderLink = useMemo(() => {
    const params = new URLSearchParams();
    if (service) params.set('service', service);
    if (subject) params.set('subject', subject);
    if (pages) params.set('pages', pages);
    if (variant === 'request') {
      if (deadlineDate) params.set('deadlineDate', deadlineDate);
      if (deadlineTime) params.set('deadlineTime', deadlineTime);
      if (requestUrgency) params.set('urgency', requestUrgency);
    } else if (urgency) {
      params.set('urgency', urgency);
    }
    const query = params.toString();
    return query ? `/order?${query}` : '/order';
  }, [variant, service, subject, pages, urgency, deadlineDate, deadlineTime, requestUrgency]);

  if (variant === 'request') {
    const shownPages = Number(pages) || 0;
    const minDate = toDateInput(new Date());
    const maxDate = maxDeadlineDate();
    const incomplete = !service || !subject || !pages || !deadlineDate || !deadlineTime || !email || !phone || !consented;
    return (
      <form className="calc-card request-card" onSubmit={(event) => event.preventDefault()}>
        <div className="request-heading">
          <h2>Assignment Request</h2>
          <p>Choose the service and key requirements to continue.</p>
        </div>

        <fieldset className="request-types">
          <legend className="sr-only">Choose the kind of support</legend>
          {serviceGroups.map((group) => (
            <label key={group.label} className={activeGroup === group.label ? 'selected' : ''}>
              <input type="radio" name="request-type" value={group.service} checked={service === group.service} onChange={() => setService(group.service)} />
              <span className="request-radio" aria-hidden="true" />
              {group.label}
            </label>
          ))}
        </fieldset>

        <div className="request-fields">
          <label className="request-field">
            <span>Email</span>
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Email address" autoComplete="email" required />
          </label>
          <label className="request-field">
            <span>Phone number</span>
            <div className="request-phone">
              <CountryCodeSelect value={countryCode} onChange={setCountryCode} />
              <input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="Phone number" autoComplete="tel-national" required />
            </div>
          </label>
          <label className="request-field">
            <span>Subject / course</span>
            <select value={subject} onChange={(event) => setSubject(event.target.value)} required>
              <option value="">Choose a subject</option>
              {subjects.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label className="request-field request-pages">
            <span>Pages <small>{shownPages ? `${shownPages * WORDS_PER_PAGE} words` : 'Choose length'}</small></span>
            <div className="request-stepper">
              <button type="button" onClick={() => setPages(String(Math.max(1, shownPages - 1)))} disabled={shownPages <= 1} aria-label="Remove one page">−</button>
              <output>{shownPages || '—'}</output>
              <button type="button" onClick={() => setPages(String(Math.min(calculator.maxPages, shownPages + 1)))} aria-label="Add one page">+</button>
            </div>
          </label>
        </div>

        <div className="deadline-picker-row">
          <div className="deadline-field">
            <label htmlFor="rq-deadline-date">DEADLINE DATE</label>
            <input
              id="rq-deadline-date"
              type="date"
              className="deadline-pill"
              min={minDate}
              max={maxDate}
              value={deadlineDate}
              onChange={(event) => setDeadlineDate(event.target.value)}
              suppressHydrationWarning
              required
            />
          </div>
          <div className="deadline-field">
            <label htmlFor="rq-deadline-time">DEADLINE TIME</label>
            <select
              id="rq-deadline-time"
              className="deadline-pill"
              value={deadlineTime}
              onChange={(event) => setDeadlineTime(event.target.value)}
            >
              {DEADLINE_TIMES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <label className="request-consent">
          <input type="checkbox" checked={consented} onChange={(event) => setConsented(event.target.checked)} />
          <span>I agree to continue to the order review with these details.</span>
        </label>
        <Link to={orderLink} aria-disabled={incomplete} className={`btn btn-accent btn-block request-submit${incomplete ? ' is-disabled' : ''}`} onClick={(event) => {
          const form = event.currentTarget.closest('form');
          if (!form?.reportValidity() || incomplete) {
            event.preventDefault();
            return;
          }
          writeSession('iah-registration-prefill', { email: email.trim(), countryCode, phone: phone.trim() });
        }}>
          Continue with my brief
        </Link>
      </form>
    );
  }

  const price = (server || local).subtotal;
  const discounted = price * (1 - calculator.discount);

  return (
    <form className="calc-card" id="order" onSubmit={(e) => e.preventDefault()}>
      <div className="calc-ribbon" aria-hidden="true">
        <span>
          <small>Up to</small> 51% OFF
        </span>
      </div>
      <h3 className="calc-title">Price Calculator</h3>

      <div className="calc-body">
        <select aria-label="Select Services" value={service} onChange={(e) => setService(e.target.value)}>
          <option value="">Select Services</option>
          {calculator.services.map((s) => (
            <option key={s.label}>{s.label}</option>
          ))}
        </select>

        <select aria-label="Select Subject" value={subject} onChange={(e) => setSubject(e.target.value)}>
          <option value="">Select Subject</option>
          {subjects.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>

        <div className="calc-row">
          <select aria-label="Select Pages" value={pages} onChange={(e) => setPages(e.target.value)}>
            <option value="">Select Pages</option>
            {Array.from({ length: calculator.maxPages }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n} {n === 1 ? 'Page' : 'Pages'} / {n * WORDS_PER_PAGE} Words
              </option>
            ))}
          </select>
          <select aria-label="Select Urgency" value={urgency} onChange={(e) => setUrgency(e.target.value)}>
            <option value="">Select Urgency</option>
            {calculator.urgency.map((u) => (
              <option key={u.label}>{u.label}</option>
            ))}
          </select>
        </div>

        <div className="calc-prices" aria-live="polite">
          <div className="calc-line">
            <span>
              <b>Prices</b> Starts From
            </span>
            <span>
              INR <s>{formatINR(price)}</s>
            </span>
          </div>
          <div className="calc-line">
            <span>
              Offer Discount <em>{Math.round(calculator.discount * 100)}% Off</em>
            </span>
            <strong>INR {formatINR(discounted)}</strong>
          </div>
        </div>

        <div className="calc-actions">
          <Link to={orderLink} className="btn btn-accent btn-block btn-calc">
            Order Now
          </Link>
          <button type="button" className="btn btn-outline btn-block btn-calc-alt" onClick={onMoreDiscounts}>
            Get More Discounts
          </button>
        </div>
      </div>
    </form>
  );
}
