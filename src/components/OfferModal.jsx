import { useEffect, useState } from 'react';
import { goTo } from '../lib/navigation.jsx';
import { FaCheckCircle, FaGift, FaHeadset, FaPenFancy, FaPoundSign, FaRegClock } from 'react-icons/fa';
import api from '../api/index.js';
import { errorMessage } from '../api/errors.js';
import { Modal } from './common.jsx';
import { CountryCodeSelect } from './ui.jsx';
import { contact, offerCards } from '../data/siteData.js';

const perks = [
  { icon: FaPoundSign, text: 'Affordable Prices' },
  { icon: FaHeadset, text: '24/7 Support' },
  { icon: FaPenFancy, text: 'Human-Written Content' },
];

const OFFER_SECONDS = 60;

/* Stack of poster cards; the front card moves to the back every few seconds. */
function CardStack() {
  const [front, setFront] = useState(0);
  const n = offerCards.length;

  useEffect(() => {
    const id = setInterval(() => setFront((f) => (f + 1) % n), 2600);
    return () => clearInterval(id);
  }, [n]);

  return (
    <div className="lto-stack" aria-hidden="true">
      {offerCards.map((card, i) => {
        const pos = (i - front + n) % n;
        return (
          <div
            key={card.title}
            className={`lto-card card-${i + 1}`}
            style={{
              '--pos': pos,
              zIndex: n - pos,
              backgroundImage: card.image ? `url(${card.image})` : undefined,
            }}
          >
            <div className="lto-card-body">
              <small>{card.kicker}</small>
              <strong>{card.title}</strong>
              <span>{card.text}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Countdown({ running }) {
  const [left, setLeft] = useState(OFFER_SECONDS);

  useEffect(() => {
    if (!running) return undefined;
    setLeft(OFFER_SECONDS);
    const id = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [running]);

  return (
    <div className="lto-timer">
      <div className="lto-timer-row">
        <FaRegClock className="watch" />
        <span>
          Offer expires in <b>00:{String(left).padStart(2, '0')}</b>
        </span>
      </div>
      <div className="lto-bar">
        <span style={{ width: `${(left / OFFER_SECONDS) * 100}%` }} />
      </div>
    </div>
  );
}

// Offer popup sign-up: POST /leads/offer (original: offer popup register form).
export default function OfferModal({ open, onClose }) {
  const [form, setForm] = useState({ name: '', countryCode: '+91', phone: '', whatsappOptIn: true });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const close = () => {
    setDone('');
    setError('');
    onClose();
  };
  const startOrder = () => {
    close();
    goTo(`/order?code=${contact.promoCode}`);
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await api.leads.offer(form);
      setDone(res.message);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={close} width={820}>
      {!done ? (
        <div className="lto">
          <div className="lto-head">
            <FaGift className="lto-gift" />
            <div>
              <p className="lto-title">Limited Time Offer</p>
              <p className="lto-sub">
                Exclusive Library Membership + <b>FREE $300</b> Wallet balance
              </p>
            </div>
          </div>

          <div className="lto-body">
            <CardStack />

            <form className="modal-form lto-form" onSubmit={submit}>
              <p className="lto-label">Get $300 Now</p>
              <Countdown running={open} />
              <label>
                Name
                <input required placeholder="Your name" autoComplete="name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
              </label>
              <label>
                Mobile No.
                <div className="phone-input">
                  <CountryCodeSelect value={form.countryCode} onChange={(v) => setForm((f) => ({ ...f, countryCode: v }))} />
                  <input
                    required
                    type="tel"
                    placeholder="Enter your mobile no."
                    autoComplete="tel-national"
                    value={form.phone}
                    onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  />
                </div>
              </label>
              <label className="checkbox">
                <input type="checkbox" checked={form.whatsappOptIn} onChange={(e) => setForm((f) => ({ ...f, whatsappOptIn: e.target.checked }))} /> Get updates on WhatsApp
              </label>
              {error && (
                <p className="form-error" role="alert">
                  {error}
                </p>
              )}
              <button type="submit" className="btn btn-accent btn-block btn-shine" disabled={busy}>
                {busy ? 'Please wait…' : 'Continue'}
              </button>
              <ul className="perk-list">
                {perks.map(({ icon: Icon, text }) => (
                  <li key={text}>
                    <Icon /> {text}
                  </li>
                ))}
              </ul>
            </form>
          </div>
        </div>
      ) : (
        <div className="modal-success">
          <FaCheckCircle />
          <p>{done}</p>
          <button type="button" className="btn btn-primary" onClick={startOrder}>
            Start My Order
          </button>
        </div>
      )}
    </Modal>
  );
}
