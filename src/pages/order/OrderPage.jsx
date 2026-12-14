import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Link, goTo } from '../../lib/navigation.jsx';
import { FaMinus, FaPlus, FaPaperclip, FaTimes, FaLock, FaCheckCircle, FaWhatsapp } from 'react-icons/fa';
import api from '../../api/index.js';
import { errorMessage, isAbort } from '../../api/errors.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import useApi from '../../hooks/useApi.js';
import usePageTitle from '../../hooks/usePageTitle.js';
import { calculator, modules, whatsappLink } from '../../data/siteData.js';
import { LEVELS, MAX_PAGES, WORDS_PER_PAGE, DEFAULT_COUPON, URGENCY_HOURS, quotePrice } from '../../lib/pricing.js';
import { formatINR, formatDateTime, fileSize } from '../../lib/format.js';
import { readSession, writeSession, removeSession, FILE_WARNING_KEY } from '../../lib/storage.js';
import { PageHeader, Field, Alert, Loader } from '../../components/ui.jsx';
import RazorpayDemoModal from '../../components/RazorpayDemoModal.jsx';
import { openRazorpayCheckout } from '../../lib/razorpay.js';

/*
 * Order form (replaces the original's customerpanel /order page).
 * Step 1: requirements. Step 2: price, coupon, files, wallet and payment.
 * Prefill from links: /order?service=&subject=&level=&pages=&urgency=&topic=&writer=&code=
 * The draft is kept in sessionStorage, so logging in half-way does not lose anything.
 */

const DRAFT_KEY = 'iah-order-draft';
const PREFILL_KEYS = ['service', 'subject', 'level', 'pages', 'urgency', 'topic', 'instructions', 'writer'];

const toDateInput = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const addDaysDate = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toDateInput(d);
};

const maxDeadlineDate = () => {
  const d = new Date();
  d.setMonth(d.getMonth() + 4);
  return toDateInput(d);
};

const DEADLINE_TIMES = Array.from({ length: 24 }, (_, h) => {
  const val = `${String(h).padStart(2, '0')}:00`;
  const h12 = h % 12 || 12;
  const ampm = h < 12 ? 'AM' : 'PM';
  return { value: val, label: `${h12}:00 ${ampm}` };
});

function dateFromUrgency(urgency) {
  const hours = URGENCY_HOURS[urgency] || 240;
  return toDateInput(new Date(Date.now() + hours * 3600 * 1000));
}

function urgencyFromDeadline(dateStr, timeStr) {
  const target = new Date(`${dateStr}T${timeStr || '22:00'}:00`);
  if (Number.isNaN(target.getTime())) return '10 Days';
  const hours = (target.getTime() - Date.now()) / 3600000;
  if (hours <= 12) return '12 Hours';
  if (hours <= 24) return '24 Hours';
  if (hours <= 48) return '2 Days';
  if (hours <= 72) return '3 Days';
  if (hours <= 120) return '5 Days';
  if (hours <= 168) return '7 Days';
  return '10 Days';
}

const EMPTY = {
  service: '',
  subject: '',
  level: 'Undergraduate',
  pages: 1,
  urgency: '10 Days',
  deadlineDate: addDaysDate(7),
  deadlineTime: '22:00',
  topic: '',
  instructions: '',
  writer: '',
};
const MAX_FILES = 10;
const MAX_FILE_MB = 25;
const REVIEW_PATH = '/order?step=review';

const FALLBACK_OPTIONS = {
  services: calculator.services.map(({ label }) => label),
  subjects: modules,
  urgencies: calculator.urgency.map(({ label }) => label),
  levels: LEVELS.map(({ label }) => label),
};

const PROMISES = ['Plagiarism-free work with a free report', 'Unlimited free revisions', 'Money-back guarantee', 'Your details stay confidential'];

const clampPages = (value) => Math.min(MAX_PAGES, Math.max(1, Math.round(Number(value) || 1)));

function initialState(params) {
  const fromLink = PREFILL_KEYS.some((k) => params.get(k)) || Boolean(params.get('code'));
  const draft = fromLink ? null : readSession(DRAFT_KEY);
  const form = { ...EMPTY, ...(draft?.form || {}) };
  if (fromLink) {
    PREFILL_KEYS.forEach((key) => {
      const value = params.get(key);
      if (value) form[key] = value;
    });
  }
  if (!FALLBACK_OPTIONS.services.includes(form.service)) form.service = '';
  if (!FALLBACK_OPTIONS.urgencies.includes(form.urgency)) form.urgency = EMPTY.urgency;
  if (fromLink && params.get('urgency')) form.deadlineDate = dateFromUrgency(form.urgency);
  if (!form.deadlineDate || form.deadlineDate < toDateInput(new Date()) || form.deadlineDate > maxDeadlineDate()) {
    form.deadlineDate = dateFromUrgency(form.urgency);
  }
  if (!DEADLINE_TIMES.some((t) => t.value === form.deadlineTime)) form.deadlineTime = EMPTY.deadlineTime;
  form.urgency = urgencyFromDeadline(form.deadlineDate, form.deadlineTime);
  if (!FALLBACK_OPTIONS.levels.includes(form.level)) form.level = EMPTY.level;
  form.pages = clampPages(form.pages);
  const complete = Boolean(form.service && form.subject);
  const wantsReview = params.get('step') === 'review' || draft?.step === 'review';
  return {
    form,
    coupon: String(params.get('code') || draft?.coupon || DEFAULT_COUPON.code).toUpperCase(),
    couponFromLink: Boolean(params.get('code')),
    step: complete && wantsReview ? 'review' : 'details',
  };
}

// Services, subjects, deadlines and levels from the API, with the built-in lists as a fallback.
function useOrderOptions() {
  const { data } = useApi(() => Promise.all([api.pricing.services(), api.pricing.subjects(), api.pricing.urgencies(), api.pricing.levels()]), []);
  return useMemo(() => {
    if (!data) return FALLBACK_OPTIONS;
    const [services, subjects, urgencies, levels] = data;
    return {
      services: services.map((s) => s.label),
      subjects,
      urgencies: urgencies.map((u) => u.label),
      levels: levels.map((l) => l.label),
    };
  }, [data]);
}

export default function OrderPage() {
  usePageTitle('Place your order', 'Tell us what you need, see your price instantly and pay securely.');
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user, ready } = useAuth();
  const options = useOrderOptions();
  const { data: settings } = useApi(() => api.meta.config(), []);

  const [init] = useState(() => initialState(params));
  const [form, setForm] = useState(init.form);
  const [step, setStep] = useState(init.step);
  const [errors, setErrors] = useState({});

  const [couponInput, setCouponInput] = useState(init.coupon);
  const [coupon, setCoupon] = useState(null); // validated: { code, percent, description }
  const [couponMsg, setCouponMsg] = useState('');
  const [couponBusy, setCouponBusy] = useState(false);
  const couponRequest = useRef(0);

  const [useWallet, setUseWallet] = useState(false);
  const [files, setFiles] = useState([]);
  const [fileError, setFileError] = useState('');
  const [pending, setPending] = useState(null); // order created, payment not finished
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [demoRazorpay, setDemoRazorpay] = useState(null);
  const [pendingWarning, setPendingWarning] = useState('');
  const finished = useRef(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const setDeadlinePart = (key) => (e) => {
    const val = e.target.value;
    setForm((f) => {
      const nextDate = key === 'deadlineDate' ? val : f.deadlineDate;
      const nextTime = key === 'deadlineTime' ? val : f.deadlineTime;
      return {
        ...f,
        [key]: val,
        urgency: urgencyFromDeadline(nextDate, nextTime),
      };
    });
  };
  const deadlineIso = useMemo(() => {
    const d = new Date(`${form.deadlineDate}T${form.deadlineTime || '22:00'}:00`);
    return Number.isNaN(d.getTime()) ? new Date(Date.now() + 7 * 86400000).toISOString() : d.toISOString();
  }, [form.deadlineDate, form.deadlineTime]);
  const setPages = (value) => setForm((f) => ({ ...f, pages: clampPages(value) }));
  const pages = clampPages(form.pages);
  const walletBalance = user?.walletBalance || 0;

  // Links with prefill values are used once; afterwards the saved draft wins on reload.
  useEffect(() => {
    if ([...params.keys()].length) navigate('/order', { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (finished.current) return;
    writeSession(DRAFT_KEY, { form, coupon: coupon?.code || couponInput.trim().toUpperCase(), step });
  }, [form, coupon, couponInput, step]);

  const firstStep = useRef(true);
  useEffect(() => {
    if (firstStep.current) {
      firstStep.current = false;
      return;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [step]);

  // Requested writer (from "Hire" buttons): /order?writer=<slug>
  const writerReq = useApi((opts) => api.writers.get(form.writer, opts), [form.writer], { enabled: Boolean(form.writer) });
  const writer = form.writer ? writerReq.data : null;
  useEffect(() => {
    if (writerReq.error?.status === 404) setForm((f) => ({ ...f, writer: '' }));
  }, [writerReq.error]);

  // Drop a service the API does not offer (only matters with a real backend).
  useEffect(() => {
    if (form.service && !options.services.includes(form.service)) setForm((f) => ({ ...f, service: '' }));
  }, [options.services, form.service]);

  const subjects = form.subject && !options.subjects.includes(form.subject) ? [form.subject, ...options.subjects] : options.subjects;

  // quiet: a code we filled in ourselves (the default offer) is simply removed when it does not apply.
  const applyCoupon = async (raw, { quiet = false } = {}) => {
    const code = String(raw || '').trim().toUpperCase();
    const id = ++couponRequest.current;
    setCouponMsg('');
    if (!code) {
      setCoupon(null);
      return;
    }
    setCouponBusy(true);
    try {
      const res = await api.coupons.validate(code);
      if (id !== couponRequest.current) return;
      setCoupon(res);
      setCouponInput(res.code);
    } catch (err) {
      if (id !== couponRequest.current) return;
      setCoupon(null);
      if (quiet && err?.status >= 400 && err?.status < 500) setCouponInput('');
      else setCouponMsg(errorMessage(err));
    } finally {
      if (id === couponRequest.current) setCouponBusy(false);
    }
  };

  // Validate the starting coupon, and again after logging in (some codes depend on order history).
  useEffect(() => {
    if (!ready) return;
    const code = coupon?.code || couponInput;
    if (code) applyCoupon(code, { quiet: !init.couponFromLink && code.trim().toUpperCase() === DEFAULT_COUPON.code });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, user?.id]);

  const removeCoupon = () => {
    couponRequest.current += 1;
    setCoupon(null);
    setCouponInput('');
    setCouponMsg('');
  };

  // Instant local estimate, replaced by the server quote (POST /price/calculate) when it arrives.
  const local = useMemo(
    () =>
      quotePrice({
        service: form.service,
        level: form.level,
        pages,
        urgency: form.urgency,
        couponPercent: coupon?.percent || 0,
        walletUsed: useWallet ? walletBalance : 0,
      }),
    [form.service, form.level, pages, form.urgency, coupon, useWallet, walletBalance]
  );
  const [quote, setQuote] = useState(null);
  useEffect(() => {
    setQuote(null);
    if (!form.service) return undefined;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      api.pricing
        .calculate(
          { service: form.service, subject: form.subject, level: form.level, pages, urgency: form.urgency, coupon: coupon?.code, useWallet: useWallet && Boolean(user) },
          { signal: controller.signal }
        )
        .then((res) => {
          if (!controller.signal.aborted) setQuote(res);
        })
        .catch((err) => {
          if (!isAbort(err)) setQuote(null);
        });
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [form.service, form.subject, form.level, pages, form.urgency, coupon, useWallet, user]);
  const price = quote || local;

  const toReview = (e) => {
    e.preventDefault();
    const next = {};
    if (!form.service) next.service = 'Please choose a service.';
    if (!form.subject) next.subject = 'Please choose a subject.';
    setErrors(next);
    if (!files.length) setFileError('Please attach at least one file.');
    if (Object.keys(next).length) {
      document.getElementById(next.service ? 'o-service' : 'o-subject')?.focus();
      return;
    }
    if (!files.length) {
      document.getElementById('o-files')?.focus();
      return;
    }
    setPages(form.pages);
    setStep('review');
  };

  const addFiles = (e) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = '';
    const limit = MAX_FILE_MB * 1024 * 1024;
    const tooBig = picked.filter((f) => f.size > limit);
    const ok = picked.filter((f) => f.size <= limit);
    const room = MAX_FILES - files.length;
    setFiles((list) => [...list, ...ok].slice(0, MAX_FILES));
    if (tooBig.length) setFileError(`${tooBig.map((f) => f.name).join(', ')}: larger than ${MAX_FILE_MB} MB.`);
    else if (ok.length > room) setFileError(`You can attach up to ${MAX_FILES} files.`);
    else setFileError('');
  };
  const removeFile = (index) => setFiles((list) => list.filter((_, i) => i !== index));

  const pay = async () => {
    if (!pending && !files.length) {
      setFileError('Please attach at least one file.');
      document.getElementById('o-files-review')?.focus();
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    let order = pending;
    let fileWarning = '';
    try {
      if (!order) {
        order = await api.orders.create({
          service: form.service,
          subject: form.subject,
          level: form.level,
          pages,
          urgency: form.urgency,
          deadline: deadlineIso,
          topic: form.topic.trim(),
          instructions: form.instructions.trim(),
          writer: form.writer || undefined,
          coupon: coupon?.code,
        });
        setPending(order);
        if (files.length) {
          try {
            order = await api.orders.uploadFiles(order.id, files);
          } catch (err) {
            fileWarning = `Your files could not be uploaded (${errorMessage(err)}). You can add them from the order page.`;
          }
        }
      }
      const res = await api.payments.checkout(order.id, { useWallet: useWallet && walletBalance > 0 });
      if (res.razorpayCheckout) {
        await openRazorpayCheckout(res.razorpayCheckout, {
          onSuccess: (paidOrder) => {
            finished.current = true;
            removeSession(DRAFT_KEY);
            if (fileWarning) writeSession(FILE_WARNING_KEY, fileWarning);
            goTo(`/order/success/${encodeURIComponent(paidOrder.id)}`, { replace: true });
          },
          onCancel: () => {
            setBusy(false);
            setError('Payment cancelled. Your order is saved—click Pay when you are ready.');
          },
          onError: (msg) => {
            setBusy(false);
            setError(msg);
          },
        });
        return;
      }
      if (res.demoRazorpay) {
        setPendingWarning(fileWarning);
        setDemoRazorpay(res.demoRazorpay);
        setBusy(false);
        return;
      }
      finished.current = true;
      removeSession(DRAFT_KEY);
      if (res.redirectUrl) {
        window.location.assign(res.redirectUrl); // payment gateway page
        return;
      }
      // The confirmation is a separate page: pass the upload warning along for this tab.
      if (fileWarning) writeSession(FILE_WARNING_KEY, fileWarning);
      goTo(`/order/success/${encodeURIComponent(order.id)}`, { replace: true });
    } catch (err) {
      if (err?.status === 503) {
        // Online payment is not set up yet: the order is saved and the team arranges payment.
        finished.current = true;
        removeSession(DRAFT_KEY);
        setNotice(errorMessage(err));
      } else setError(errorMessage(err));
      setBusy(false);
    }
  };

  const walletCovers = useWallet && walletBalance >= (price?.total || 0);
  const payOnline = Boolean(settings?.payments) || walletCovers;
  const PAY_NOTES = {
    stripe: 'You pay securely on Stripe (card, Apple Pay or Google Pay). We never see your card details.',
    razorpay: 'You pay securely on Razorpay (UPI, card, net banking or wallet). We never see your payment details.',
    razorpay_demo: 'Demo Razorpay Checkout (Test Mode) — simulate UPI, Card, Netbanking or Wallet payment with no real charge.',
  };

  const loginNext = encodeURIComponent(REVIEW_PATH);

  return (
    <>
      <PageHeader
        title="Place your order"
        subtitle="Tell us what you need, see your price instantly and pay securely."
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Order now' }]}
      >
        <ol className="order-steps">
          <li className={step === 'details' ? 'current' : 'done'}>
            <span aria-hidden="true">{step === 'details' ? '1' : <FaCheckCircle />}</span> Requirements
          </li>
          <li className={step === 'review' ? 'current' : ''} aria-current={step === 'review' ? 'step' : undefined}>
            <span aria-hidden="true">2</span> Review and pay
          </li>
        </ol>
      </PageHeader>

      <section className="section order-section">
        <div className="container content-with-aside">
          <div className="order-main">
            {step === 'details' ? (
              <form className="form-card" onSubmit={toReview} noValidate>
                <h2>Your requirements</h2>
                <div className="form-grid-2">
                  <Field label="Service" htmlFor="o-service" error={errors.service}>
                    <select id="o-service" className="form-control" value={form.service} onChange={set('service')} required>
                      <option value="">Select a service</option>
                      {options.services.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Subject" htmlFor="o-subject" error={errors.subject}>
                    <select id="o-subject" className="form-control" value={form.subject} onChange={set('subject')} required>
                      <option value="">Select a subject</option>
                      {subjects.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Academic level" htmlFor="o-level">
                    <select id="o-level" className="form-control" value={form.level} onChange={set('level')}>
                      {options.levels.map((l) => (
                        <option key={l}>{l}</option>
                      ))}
                    </select>
                  </Field>
                </div>

                <div className="deadline-picker-row">
                  <div className="deadline-field">
                    <label htmlFor="o-deadline-date">DEADLINE DATE</label>
                    <input
                      id="o-deadline-date"
                      type="date"
                      className="deadline-pill"
                      min={toDateInput(new Date())}
                      max={maxDeadlineDate()}
                      value={form.deadlineDate}
                      onChange={setDeadlinePart('deadlineDate')}
                      required
                    />
                  </div>
                  <div className="deadline-field">
                    <label htmlFor="o-deadline-time">DEADLINE TIME</label>
                    <select
                      id="o-deadline-time"
                      className="deadline-pill"
                      value={form.deadlineTime}
                      onChange={setDeadlinePart('deadlineTime')}
                    >
                      {DEADLINE_TIMES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <p className="field-hint deadline-hint">Due by {formatDateTime(deadlineIso)} (selectable up to 4 months ahead)</p>

                <Field label="Number of pages" htmlFor="o-pages" hint={`${pages * WORDS_PER_PAGE} words (${WORDS_PER_PAGE} words per page)`}>
                  <div className="stepper">
                    <button type="button" onClick={() => setPages(pages - 1)} disabled={pages <= 1} aria-label="Fewer pages">
                      <FaMinus />
                    </button>
                    <input
                      id="o-pages"
                      type="number"
                      min="1"
                      max={MAX_PAGES}
                      inputMode="numeric"
                      className="form-control"
                      value={form.pages}
                      onChange={set('pages')}
                      onBlur={() => setPages(form.pages)}
                    />
                    <button type="button" onClick={() => setPages(pages + 1)} disabled={pages >= MAX_PAGES} aria-label="More pages">
                      <FaPlus />
                    </button>
                  </div>
                </Field>

                <Field label="Topic or title" htmlFor="o-topic" hint="Leave blank if you would like the writer to choose one.">
                  <input id="o-topic" className="form-control" value={form.topic} onChange={set('topic')} maxLength={200} />
                </Field>
                <Field label="Instructions" htmlFor="o-instructions" hint="Marking criteria, referencing style, sources to use, anything your tutor asked for.">
                  <textarea id="o-instructions" className="form-control" rows={6} value={form.instructions} onChange={set('instructions')} maxLength={5000} />
                </Field>

                <Field label="Files *" htmlFor="o-files" error={fileError}>
                  <label className="file-drop" htmlFor="o-files">
                    <input id="o-files" type="file" multiple onChange={addFiles} />
                    <FaPaperclip aria-hidden="true" />
                    <span>
                      Attach your assignment brief, rubric or notes (required)
                      <small>
                        Up to {MAX_FILES} files, {MAX_FILE_MB} MB each
                      </small>
                    </span>
                  </label>
                  {files.length > 0 && (
                    <ul className="file-list">
                      {files.map((file, i) => (
                        <li key={`${file.name}-${file.size}-${i}`}>
                          <span className="file-name">{file.name}</span>
                          <small>{fileSize(file.size)}</small>
                          <button type="button" className="icon-btn" onClick={() => removeFile(i)} aria-label={`Remove ${file.name}`}>
                            <FaTimes />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </Field>

                {form.writer && (
                  <div className="writer-pick">
                    <span>
                      Requested writer: <strong>{writer ? writer.name : form.writer}</strong>
                      {writer?.subject && <small> · {writer.subject}</small>}
                    </span>
                    <button type="button" className="link-btn" onClick={() => setForm((f) => ({ ...f, writer: '' }))}>
                      Remove
                    </button>
                  </div>
                )}

                <div className="form-actions">
                  <button type="submit" className="btn btn-accent btn-lg">
                    Continue to price
                  </button>
                </div>
              </form>
            ) : (
              <div className="form-card">
                <div className="review-head">
                  <h2>Review your order</h2>
                  {!pending && (
                    <button type="button" className="link-btn" onClick={() => setStep('details')}>
                      Edit details
                    </button>
                  )}
                </div>
                <dl className="summary-list">
                  <div>
                    <dt>Service</dt>
                    <dd>{form.service}</dd>
                  </div>
                  <div>
                    <dt>Subject</dt>
                    <dd>{form.subject}</dd>
                  </div>
                  <div>
                    <dt>Level</dt>
                    <dd>{form.level}</dd>
                  </div>
                  <div>
                    <dt>Length</dt>
                    <dd>
                      {pages} {pages === 1 ? 'page' : 'pages'} / {pages * WORDS_PER_PAGE} words
                    </dd>
                  </div>
                  <div>
                    <dt>Deadline</dt>
                    <dd>
                      {form.urgency} (by {formatDateTime(deadlineIso)})
                    </dd>
                  </div>
                  {form.topic && (
                    <div>
                      <dt>Topic</dt>
                      <dd>{form.topic}</dd>
                    </div>
                  )}
                  {form.writer && (
                    <div>
                      <dt>Writer</dt>
                      <dd>{writer ? writer.name : form.writer}</dd>
                    </div>
                  )}
                </dl>
                {form.instructions && (
                  <div className="summary-note">
                    <h3>Instructions</h3>
                    <p>{form.instructions}</p>
                  </div>
                )}

                <h3 className="form-subhead">Coupon code</h3>
                <form
                  className="coupon-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    applyCoupon(couponInput);
                  }}
                >
                  <input
                    className="form-control"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Enter a code"
                    aria-label="Coupon code"
                    disabled={Boolean(pending) || Boolean(coupon)}
                  />
                  {coupon ? (
                    <button type="button" className="btn btn-outline btn-sm" onClick={removeCoupon} disabled={Boolean(pending)}>
                      Remove
                    </button>
                  ) : (
                    <button type="submit" className="btn btn-primary btn-sm" disabled={couponBusy || Boolean(pending) || !couponInput.trim()}>
                      {couponBusy ? 'Checking…' : 'Apply'}
                    </button>
                  )}
                </form>
                {coupon && (
                  <p className="field-ok">
                    <FaCheckCircle aria-hidden="true" /> {coupon.code} applied: {coupon.percent}% off
                  </p>
                )}
                {couponMsg && <p className="field-error">{couponMsg}</p>}
                {!coupon && !couponMsg && (
                  <p className="field-hint">
                    See all codes on the <Link to="/offers">offers page</Link>.
                  </p>
                )}

                {!ready && <Loader label="Checking your session…" />}
                {ready && user && (
                  <>
                    <h3 className="form-subhead">Files *</h3>
                    <label className={`file-drop${pending ? ' disabled' : ''}`} htmlFor="o-files-review">
                      <input id="o-files-review" type="file" multiple onChange={addFiles} disabled={Boolean(pending)} />
                      <FaPaperclip aria-hidden="true" />
                      <span>
                        Attach your brief, rubric or notes (required)
                        <small>
                          Up to {MAX_FILES} files, {MAX_FILE_MB} MB each
                        </small>
                      </span>
                    </label>
                    {fileError && <p className="field-error">{fileError}</p>}
                    {files.length > 0 && (
                      <ul className="file-list">
                        {files.map((file, i) => (
                          <li key={`${file.name}-${file.size}-${i}`}>
                            <span className="file-name">{file.name}</span>
                            <small>{fileSize(file.size)}</small>
                            {!pending && (
                              <button type="button" className="icon-btn" onClick={() => removeFile(i)} aria-label={`Remove ${file.name}`}>
                                <FaTimes />
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}

                    {walletBalance > 0 && (
                      <label className="checkbox-line">
                        <input type="checkbox" checked={useWallet} onChange={(e) => setUseWallet(e.target.checked)} /> Use my wallet balance ({formatINR(walletBalance)})
                      </label>
                    )}

                    {error && <Alert tone="error">{error}</Alert>}
                    {notice && <Alert tone="info">{notice}</Alert>}
                    {pending && !notice && (
                      <Alert tone="info">
                        Order {pending.id} is saved. Finish paying here, or later from <Link to={`/dashboard/orders/${encodeURIComponent(pending.id)}`}>the order page</Link>.
                      </Alert>
                    )}
                    <button type="button" className="btn btn-accent btn-block btn-lg pay-btn" onClick={pay} disabled={busy}>
                      <FaLock aria-hidden="true" /> {busy ? 'Processing…' : payOnline ? `Pay ${formatINR(price.total)}` : 'Place order'}
                    </button>
                    <p className="pay-note">{walletCovers ? 'Paid in full from your wallet.' : PAY_NOTES[settings?.payments] || 'Our team will contact you to arrange payment once your order is placed.'}</p>
                  </>
                )}
                {ready && !user && (
                  <div className="locked-box">
                    <FaLock className="locked-icon" aria-hidden="true" />
                    <h3>Log in to place your order</h3>
                    <p>Your details are saved. Log in or create a free account to attach files and pay.</p>
                    <div className="card-actions">
                      <Link className="btn btn-accent" to={`/login?next=${loginNext}`}>
                        Log in
                      </Link>
                      <Link className="btn btn-outline" to={`/register?next=${loginNext}`}>
                        Create account
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <aside className="aside-card order-summary" aria-live="polite">
            <h2>Your price</h2>
            {form.service ? (
              <dl className="price-lines">
                <div>
                  <dt>
                    {pages} × {formatINR(price.perPage)}
                  </dt>
                  <dd>{formatINR(price.subtotal)}</dd>
                </div>
                {price.discount > 0 && (
                  <div className="saving">
                    <dt>Coupon ({price.couponPercent}% off)</dt>
                    <dd>− {formatINR(price.discount)}</dd>
                  </div>
                )}
                {price.walletUsed > 0 && (
                  <div className="saving">
                    <dt>Wallet</dt>
                    <dd>− {formatINR(price.walletUsed)}</dd>
                  </div>
                )}
                <div className="total">
                  <dt>Total</dt>
                  <dd>{formatINR(price.total)}</dd>
                </div>
              </dl>
            ) : (
              <p className="muted">Choose a service to see your price.</p>
            )}
            <ul className="check-list">
              {PROMISES.map((p) => (
                <li key={p}>
                  <FaCheckCircle aria-hidden="true" /> {p}
                </li>
              ))}
            </ul>
            <a className="btn btn-outline btn-block btn-sm" href={whatsappLink('Hi, I need help placing an order.')} target="_blank" rel="noopener noreferrer">
              <FaWhatsapp aria-hidden="true" /> Questions? Ask on WhatsApp
            </a>
          </aside>
        </div>
      </section>
      <RazorpayDemoModal
        session={demoRazorpay}
        onSuccess={(paidOrder) => {
          finished.current = true;
          removeSession(DRAFT_KEY);
          if (pendingWarning) writeSession(FILE_WARNING_KEY, pendingWarning);
          setDemoRazorpay(null);
          goTo(`/order/success/${encodeURIComponent(paidOrder.id)}`, { replace: true });
        }}
        onCancel={() => {
          setDemoRazorpay(null);
          setError('Payment cancelled. Your order is saved—click Pay when you are ready.');
        }}
      />
    </>
  );
}
