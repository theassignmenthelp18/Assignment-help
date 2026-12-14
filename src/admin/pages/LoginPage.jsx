import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { FaPenNib, FaLock } from 'react-icons/fa';
import { useStaff } from '../auth.jsx';
import { errorMessage } from '../../api/errors.js';
import { Loading } from '../ui.jsx';
import PasswordInput from '../../components/PasswordInput.jsx';

export default function LoginPage() {
  const { user, ready, login } = useStaff();
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const from = typeof location.state?.from === 'string' && !location.state.from.startsWith('/login') ? location.state.from : '/';

  if (!ready) return <Loading label="Checking your session…" />;
  if (user?.role === 'admin') return <Navigate to={from} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <div className="a-login">
      <div className="a-login-card">
        <div className="a-login-brand">
          <span className="a-brand-mark" aria-hidden="true">
            <FaPenNib />
          </span>
          <div>
            <strong>Assignment Help</strong>
            <span>Staff panel</span>
          </div>
        </div>
        <h1>Log in</h1>
        <p className="a-sub">For the support team. Customers log in on the website.</p>
        {user && (
          <p className="a-login-note">
            You are signed in on the website as {user.email || user.name}, which has no staff access. Log in with a staff account below.
          </p>
        )}
        <form onSubmit={submit} noValidate>
          <div className="a-field">
            <label htmlFor="a-login-email">Email</label>
            <input id="a-login-email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
          </div>
          <div className="a-field">
            <label htmlFor="a-login-password">Password</label>
            <PasswordInput
              id="a-login-password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          {error && (
            <p className="a-form-error" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="a-btn a-btn-primary a-btn-block" disabled={busy || !email.trim() || !password}>
            <FaLock aria-hidden="true" /> {busy ? 'Logging in…' : 'Log in'}
          </button>
        </form>
        <div className="a-login-foot">
          <a href="/forgot-password">Forgot your password?</a>
          <a href="/">Back to the website</a>
        </div>
      </div>
    </div>
  );
}
