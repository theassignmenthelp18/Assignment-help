import { useState } from 'react';
import { Link } from '../../lib/navigation.jsx';
import { FaWallet, FaGift } from 'react-icons/fa';
import api from '../../api/index.js';
import { errorMessage } from '../../api/errors.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import useApi from '../../hooks/useApi.js';
import usePageTitle from '../../hooks/usePageTitle.js';
import { formatINR, formatDateTime } from '../../lib/format.js';
import { Loader, ErrorState, EmptyState, Alert, Field, CountryCodeSelect } from '../../components/ui.jsx';

export default function WalletPage() {
  usePageTitle('Wallet');
  const { user, setUser } = useAuth();
  const { data: wallet, error, loading, reload } = useApi((opts) => api.wallet.get(opts), []);
  const [phone, setPhone] = useState({ countryCode: user.countryCode || '+44', phone: user.phone || '' });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const [codeSentTo, setCodeSentTo] = useState('');
  const [code, setCode] = useState('');

  // One-time INR 500 bonus for confirming a mobile number with a texted code
  // (original: Users/updatePhone + number_update).
  const claim = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      if (!codeSentTo) {
        const res = await api.users.sendPhoneCode(phone);
        setCodeSentTo(res.to);
      } else {
        const res = await api.users.verifyPhone({ ...phone, code });
        setUser(res.user);
        setCodeSentTo('');
        setCode('');
        setMessage({ tone: 'success', text: res.bonus ? `${formatINR(res.bonus)} has been added to your wallet.` : 'Your mobile number is confirmed.' });
        reload();
      }
    } catch (err) {
      setMessage({ tone: 'error', text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  if (loading && !wallet) return <Loader block label="Loading wallet…" />;
  if (error) return <ErrorState error={error} onRetry={reload} title="Could not load your wallet" />;

  return (
    <>
      <div className="dash-head">
        <h1>Wallet</h1>
      </div>

      <div className="wallet-balance">
        <FaWallet className="wallet-icon" aria-hidden="true" />
        <div>
          <span>Available balance</span>
          <strong>{formatINR(wallet.balance)}</strong>
          <small>Tick “Use my wallet balance” when you pay for an order.</small>
        </div>
        <Link to="/order" className="btn btn-accent">
          Use it on an order
        </Link>
      </div>

      {message && <Alert tone={message.tone}>{message.text}</Alert>}

      {wallet.phoneBonusAvailable && (
        <form className="dash-card bonus-card" onSubmit={claim}>
          <div className="bonus-head">
            <FaGift className="promo-icon" aria-hidden="true" />
            <div>
              <h2>Get INR 500 for your mobile number</h2>
              <p className="muted">Confirm your number with the code we text you. The bonus is added once per account.</p>
            </div>
          </div>
          <Field label="Mobile number" htmlFor="w-phone">
            <div className="phone-input">
              <CountryCodeSelect value={phone.countryCode} onChange={(v) => setPhone((p) => ({ ...p, countryCode: v }))} />
              <input
                id="w-phone"
                type="tel"
                className="form-control"
                value={phone.phone}
                onChange={(e) => setPhone((p) => ({ ...p, phone: e.target.value }))}
                required
                autoComplete="tel-national"
                disabled={Boolean(codeSentTo)}
              />
            </div>
          </Field>
          {codeSentTo && (
            <Field label={`Code sent to ${codeSentTo}`} htmlFor="w-code">
              <input id="w-code" className="form-control" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} required autoFocus />
            </Field>
          )}
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? 'Please wait…' : codeSentTo ? 'Confirm and claim INR 500' : 'Text me a code'}
            </button>
            {codeSentTo && (
              <button type="button" className="link-btn" onClick={() => setCodeSentTo('')}>
                Use a different number
              </button>
            )}
          </div>
        </form>
      )}

      <div className="dash-card">
        <h2>Transactions</h2>
        {wallet.transactions.length === 0 ? (
          <EmptyState title="No transactions yet" text="Credits and payments from your wallet show up here." />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Description</th>
                  <th scope="col" className="num">
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody>
                {wallet.transactions.map((t) => (
                  <tr key={t.id}>
                    <td data-label="Date">{formatDateTime(t.at)}</td>
                    <td data-label="Description">{t.note}</td>
                    <td data-label="Amount" className={`num ${t.type === 'credit' ? 'credit' : 'debit'}`}>
                      {t.type === 'credit' ? '+' : '−'} {formatINR(t.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
