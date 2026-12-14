import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from '../lib/navigation.jsx';
import { useHydrated } from '../lib/ssr.js';

import {
  FaCaretLeft,
  FaPhoneVolume,
  FaTimes,
  FaRegCopy,
  FaCheck,
  FaAward,
  FaUndoAlt,
  FaStar,
  FaUserGraduate,
  FaRegFileAlt,
  FaCheckCircle,
  FaWhatsapp,
  FaPhoneAlt,
} from 'react-icons/fa';
import api from '../api/index.js';
import { errorMessage } from '../api/errors.js';
import { contact, sidebarOffer } from '../data/siteData.js';
import { CountryCodeSelect } from './ui.jsx';

const CALLBACK_KEY = 'callbackRequested';

/*
 * Panel that slides in from the right edge. Rendered at <body> level,
 * closes on Esc or a click outside, and returns focus to the tab that opened it.
 */
function SidePanel({ id, open, onClose, title, fallbackFocusRef, children }) {
  const hydrated = useHydrated();
  const closeRef = useRef(null);
  const openerRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    // Return focus to whatever opened the panel. Some browsers (e.g. Safari) don't
    // focus a button on mouse click, so fall back to this panel's own tab.
    const active = document.activeElement;
    openerRef.current = active && active !== document.body ? active : fallbackFocusRef?.current;
    const onKey = (e) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    document.body.classList.add('modal-open'); // pauses background animations
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      document.body.classList.remove('modal-open');
      openerRef.current?.focus?.({ preventScroll: true });
    };
  }, [open]);

  // Rendered into <body>, which only exists in the browser: added once the page is live.
  if (!hydrated) return null;
  return createPortal(
    <>
      <div className={`sidebar-overlay${open ? ' open' : ''}`} onClick={onClose} aria-hidden="true" />
      <aside
        id={id}
        className={`sidebar-panel${open ? ' open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        inert={open ? undefined : ''}
      >
        <div className="sidebar-head">
          <h2 id={`${id}-title`}>{title}</h2>
          <button ref={closeRef} className="sidebar-close" onClick={onClose} aria-label="Close">
            <FaTimes />
          </button>
        </div>
        <div className="sidebar-body">{children}</div>
      </aside>
    </>,
    document.body
  );
}

/* "FLAT 35% OFF": 25% off + extra 10% with code, like the original's offer sidebar. */
function OfferContent({ onDone }) {
  const [copied, setCopied] = useState(false);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(sidebarOffer.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the code stays on screen to copy by hand */
    }
  };

  return (
    <>
      <div className="offer-hero">
        <img src={sidebarOffer.image} alt="" loading="lazy" decoding="async" />
        <small className="offer-kicker">Avail</small>
        <strong className="offer-big">{sidebarOffer.base}</strong>
        <span className="offer-extra">{sidebarOffer.extra}</span>
        <span className="offer-perk">{sidebarOffer.perk}</span>
      </div>

      <div className="code-box">
        <div>
          <small>Use code</small>
          <strong>{sidebarOffer.code}</strong>
          <small>{sidebarOffer.note}</small>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={copyCode}>
          {copied ? (
            <>
              <FaCheck /> Copied
            </>
          ) : (
            <>
              <FaRegCopy /> Copy
            </>
          )}
        </button>
      </div>

      <Link to={`/order?code=${sidebarOffer.code}`} className="btn btn-accent btn-block btn-lg" onClick={onDone}>
        Order Now
      </Link>

      <ul className="offer-trust">
        <li>
          <FaAward />
          <strong>Best Assistance</strong>
          <small>Ph.D. experts</small>
        </li>
        <li>
          <FaUndoAlt />
          <strong>Money Back</strong>
          <small>If not satisfied</small>
        </li>
        <li>
          <FaStar />
          <strong>4.8/5</strong>
          <small>1242+ reviews</small>
        </li>
      </ul>
    </>
  );
}

const callbackFeatures = [
  { icon: FaUserGraduate, text: '4500+ Experts' },
  { icon: FaStar, text: 'Rated 4.8/5' },
  { icon: FaAward, text: 'A+ Quality' },
  { icon: FaRegFileAlt, text: 'Free Turnitin Report' },
];

function ContactButtons() {
  return (
    <div className="cb-contact">
      <a href={contact.whatsappHref} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">
        <FaWhatsapp /> WhatsApp
      </a>
      <a href={contact.phoneHref} className="btn btn-outline btn-sm">
        <FaPhoneAlt /> {contact.phone}
      </a>
    </div>
  );
}

/*
 * "Request Call Back" form with the original's thank-you and already-requested states.
 * Sends POST /leads/callback (original: Lead/saveRcb) with a server captcha
 * (original: Contact.generateCaptcha), or POST /leads/click-to-call (original: twilio/clickToCall).
 */
function CallbackContent({ open, onDone }) {
  const [status, setStatus] = useState('form'); // 'form' | 'sent' | 'already'
  const [form, setForm] = useState({ name: '', countryCode: '+44', phone: '', answer: '' });
  const [captcha, setCaptcha] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState('');

  const loadCaptcha = () => {
    setCaptcha(null);
    api.meta
      .captcha()
      .then(setCaptcha)
      .catch((err) => setError(errorMessage(err, 'Could not load the security question. Please try again.')));
  };

  // Each time the panel opens: a fresh check question, and remember an earlier request.
  useEffect(() => {
    if (!open) return;
    setError('');
    let already = false;
    try {
      already = sessionStorage.getItem(CALLBACK_KEY) === '1';
    } catch {
      already = false;
    }
    setStatus(already ? 'already' : 'form');
    if (!already) loadCaptcha();
  }, [open]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const remember = () => {
    try {
      sessionStorage.setItem(CALLBACK_KEY, '1');
    } catch {
      /* storage unavailable: the form simply shows again next time */
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!captcha) return;
    setBusy('callback');
    setError('');
    try {
      const res = await api.leads.callback({
        name: form.name,
        countryCode: form.countryCode,
        phone: form.phone,
        captchaToken: captcha.token,
        captchaAnswer: form.answer,
      });
      remember();
      setResult(res.message);
      setStatus('sent');
    } catch (err) {
      setError(errorMessage(err));
      setForm((f) => ({ ...f, answer: '' }));
      loadCaptcha(); // each question can be used once
    } finally {
      setBusy('');
    }
  };

  const callNow = async () => {
    if (!form.phone.trim()) {
      setError('Please enter your mobile number first.');
      return;
    }
    setBusy('call');
    setError('');
    try {
      const res = await api.leads.clickToCall({ countryCode: form.countryCode, phone: form.phone });
      remember();
      setResult(res.message);
      setStatus('sent');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy('');
    }
  };

  if (status !== 'form') {
    const sent = status === 'sent';
    return (
      <div className="cb-thanks">
        <FaCheckCircle className="cb-thanks-icon" />
        <h3>{sent ? 'Thank You!' : 'You already requested a call back'}</h3>
        <p>
          {sent ? result || 'We have received your request. One of our representatives will call you shortly.' : 'We have your request and will call you as soon as possible.'}{' '}
          You can also reach us right now:
        </p>
        <ContactButtons />
        <button type="button" className="link-btn" onClick={onDone}>
          Close
        </button>
      </div>
    );
  }

  return (
    <>
      <div>
        <h3 className="cb-title">Get Amazing Services</h3>
        <ul className="cb-features">
          {callbackFeatures.map(({ icon: Icon, text }) => (
            <li key={text}>
              <Icon /> {text}
            </li>
          ))}
        </ul>
      </div>

      <form className="modal-form cb-form" onSubmit={submit}>
        <p className="muted">To talk with us, please enter your phone number.</p>
        <label>
          Name
          <input name="name" required placeholder="Enter name" autoComplete="name" value={form.name} onChange={set('name')} />
        </label>
        <label>
          Mobile No.
          <div className="phone-input">
            <CountryCodeSelect value={form.countryCode} onChange={(v) => setForm((f) => ({ ...f, countryCode: v }))} />
            <input
              name="phone"
              type="tel"
              required
              inputMode="tel"
              pattern="[0-9 ]{7,15}"
              title="7 to 15 digits"
              placeholder="Mobile no."
              autoComplete="tel-national"
              value={form.phone}
              onChange={set('phone')}
            />
          </div>
        </label>
        <label>
          Security check: {captcha ? captcha.question : 'loading…'}
          <input name="check" required inputMode="numeric" placeholder="Answer" autoComplete="off" value={form.answer} onChange={set('answer')} />
        </label>
        {error && (
          <p className="cb-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn btn-accent btn-block" disabled={Boolean(busy) || !captcha}>
          <FaPhoneVolume /> {busy === 'callback' ? 'Sending…' : 'Request Call Back'}
        </button>
        <button type="button" className="btn btn-outline btn-block" onClick={callNow} disabled={Boolean(busy)}>
          <FaPhoneAlt /> {busy === 'call' ? 'Connecting…' : 'Call me now'}
        </button>
      </form>
    </>
  );
}

/*
 * Right-edge sidebars like the original site: a "FLAT 35% OFF" offer tab and a
 * "Call Back" tab. The tabs are fixed and static; only the panels slide in.
 */
export default function Sidebars({ open, onOpen, onClose, showTabs = true }) {
  const offerTabRef = useRef(null);
  const callbackTabRef = useRef(null);

  return (
    <>
      <div className="side-tabs" hidden={!showTabs}>
        <button
          ref={offerTabRef}
          type="button"
          className="side-tab offer"
          onClick={() => onOpen('offer')}
          aria-expanded={open === 'offer'}
          aria-controls="offer-sidebar"
        >
          <FaCaretLeft aria-hidden="true" />
          <span>{sidebarOffer.tab}</span>
        </button>
        <button
          ref={callbackTabRef}
          type="button"
          className="side-tab callback"
          onClick={() => onOpen('callback')}
          aria-expanded={open === 'callback'}
          aria-controls="callback-sidebar"
        >
          <span>Call Back</span>
          <i aria-hidden="true">
            <FaPhoneVolume />
          </i>
        </button>
      </div>

      <SidePanel
        id="offer-sidebar"
        open={open === 'offer'}
        onClose={onClose}
        title="Limited Time Offer"
        fallbackFocusRef={offerTabRef}
      >
        <OfferContent onDone={onClose} />
      </SidePanel>
      <SidePanel
        id="callback-sidebar"
        open={open === 'callback'}
        onClose={onClose}
        title="Request Call Back"
        fallbackFocusRef={callbackTabRef}
      >
        <CallbackContent open={open === 'callback'} onDone={onClose} />
      </SidePanel>
    </>
  );
}
