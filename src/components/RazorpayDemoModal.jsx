import { useState } from 'react';
import { FaLock, FaTimes, FaMobileAlt, FaCreditCard, FaUniversity, FaWallet, FaCheckCircle } from 'react-icons/fa';
import api from '../api/index.js';
import { errorMessage } from '../api/errors.js';
import { formatINR } from '../lib/format.js';

const METHODS = [
  { id: 'UPI', label: 'UPI / QR', icon: FaMobileAlt, detail: 'success@razorpay (Instant Demo)' },
  { id: 'Card', label: 'Card', icon: FaCreditCard, detail: 'Visa •••• 1111 (Test Card)' },
  { id: 'Netbanking', label: 'Netbanking', icon: FaUniversity, detail: 'HDFC / SBI / ICICI Demo Bank' },
  { id: 'Wallet', label: 'Wallets', icon: FaWallet, detail: 'Paytm / PhonePe Demo' },
];

export default function RazorpayDemoModal({ session, onSuccess, onCancel }) {
  const [method, setMethod] = useState('UPI');
  const [upiId, setUpiId] = useState('success@razorpay');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!session) return null;
  const amountInr = (session.amountPaise || 0) / 100;

  const confirm = async () => {
    setBusy(true);
    setError('');
    try {
      const res = await api.payments.confirmDemo(session.orderId, {
        paymentId: session.paymentId,
        method: `${method} (Demo)`,
      });
      onSuccess(res.order);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Razorpay Demo Checkout"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1200,
        background: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(4px)',
        display: 'grid',
        placeItems: 'center',
        padding: '16px',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '420px',
          maxHeight: '92dvh',
          overflowY: 'auto',
          background: '#fff',
          borderRadius: '18px',
          boxShadow: '0 24px 60px rgba(2, 6, 23, 0.35)',
          fontFamily: 'inherit',
        }}
      >
        {/* Razorpay Header */}
        <div
          style={{
            background: 'linear-gradient(135deg, #072654 0%, #15469b 100%)',
            color: '#fff',
            padding: '18px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <strong style={{ fontSize: '16px' }}>{session.siteName || 'Assignment Help'}</strong>
              <span
                style={{
                  fontSize: '10px',
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                  background: '#f59e0b',
                  color: '#111827',
                  padding: '2px 7px',
                  borderRadius: '999px',
                }}
              >
                RAZORPAY TEST MODE
              </span>
            </div>
            <div style={{ fontSize: '12.5px', opacity: 0.85, marginTop: '3px' }}>{session.description}</div>
            <div style={{ fontSize: '22px', fontWeight: 800, marginTop: '6px' }}>{formatINR(amountInr)}</div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            aria-label="Close payment window"
            style={{
              background: 'rgba(255,255,255,0.14)',
              border: 0,
              color: '#fff',
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <FaTimes />
          </button>
        </div>

        {/* Methods */}
        <div style={{ padding: '18px 20px' }}>
          <p style={{ fontSize: '12px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 10px' }}>
            Choose a demo payment method
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px', marginBottom: '14px' }}>
            {METHODS.map((m) => {
              const Icon = m.icon;
              const active = method === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMethod(m.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    border: active ? '1.5px solid #2b84ea' : '1px solid #e2e8f0',
                    background: active ? '#eff6ff' : '#f8fafc',
                    color: active ? '#072654' : '#334155',
                    fontWeight: 600,
                    fontSize: '13.5px',
                    cursor: 'pointer',
                  }}
                >
                  <Icon style={{ color: active ? '#2b84ea' : '#64748b' }} />
                  {m.label}
                </button>
              );
            })}
          </div>

          <div
            style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '10px',
              padding: '12px 14px',
              marginBottom: '14px',
              fontSize: '13px',
              color: '#334155',
            }}
          >
            {method === 'UPI' ? (
              <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <span style={{ fontWeight: 600, fontSize: '12px', color: '#475569' }}>Demo UPI ID</span>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  style={{
                    padding: '8px 10px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '13.5px',
                    background: '#fff',
                  }}
                />
              </label>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <FaCheckCircle style={{ color: '#16a34a', flexShrink: 0 }} />
                <span>{METHODS.find((m) => m.id === method)?.detail}</span>
              </div>
            )}
          </div>

          {error && (
            <p style={{ color: '#dc2626', fontSize: '13px', margin: '0 0 12px' }} role="alert">
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={confirm}
            disabled={busy}
            style={{
              width: '100%',
              padding: '13px 16px',
              borderRadius: '10px',
              border: 0,
              background: '#2b84ea',
              color: '#fff',
              fontWeight: 700,
              fontSize: '15px',
              cursor: busy ? 'wait' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
            }}
          >
            <FaLock aria-hidden="true" />
            {busy ? 'Verifying payment…' : `Pay ${formatINR(amountInr)} (Demo)`}
          </button>

          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            style={{
              width: '100%',
              marginTop: '8px',
              padding: '9px',
              borderRadius: '8px',
              border: 0,
              background: 'transparent',
              color: '#64748b',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Cancel payment
          </button>

          <p style={{ textAlign: 'center', fontSize: '11.5px', color: '#94a3b8', margin: '10px 0 0' }}>
            Demo Razorpay simulation — no real money is charged.
          </p>
        </div>
      </div>
    </div>
  );
}
