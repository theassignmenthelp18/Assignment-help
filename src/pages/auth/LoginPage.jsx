import { useState } from 'react';
import PasswordInput from '../../components/PasswordInput.jsx';
import { Link, Redirect, goTo, useClientSearchParams } from '../../lib/navigation.jsx';
import api from '../../api/index.js';
import useApi from '../../hooks/useApi.js';
import { errorMessage } from '../../api/errors.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import { safeNext } from '../../auth/redirect.js';
import usePageTitle from '../../hooks/usePageTitle.js';
import { Field, Alert, CountryCodeSelect } from '../../components/ui.jsx';
import AuthShell from './AuthShell.jsx';

// Email-first login like the original's login popup: email -> password (existing) or sign-up (new).
export default function LoginPage() {
  usePageTitle('Login');
  const { user, login, register, verifyOtp } = useAuth();
  // The mobile-code option only appears once SMS sending is set up on the server.
  const { data: settings } = useApi(() => api.meta.config(), []);
  const otpAvailable = Boolean(settings?.otpLogin);
  const [params] = useClientSearchParams();
  const next = safeNext(params.get('next'));

  const [mode, setMode] = useState('email'); // 'email' | 'otp'
  const [step, setStep] = useState('email'); // 'email' | 'password' | 'register'
  const [form, setForm] = useState({ email: '', password: '', name: '', countryCode: '+91', phone: '', code: '' });
  const [otpSent, setOtpSent] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const targetFor = (account) => (account?.role === 'admin' && next === '/dashboard' ? '/admin' : next);

  if (user) return <Redirect to={targetFor(user)} />;

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const run = (action) => async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const checkEmail = run(async () => {
    const { exists } = await api.auth.checkEmail(form.email);
    setStep(exists ? 'password' : 'register');
  });
  const doLogin = run(async () => {
    const me = await login({ email: form.email, password: form.password });
    goTo(targetFor(me), { replace: true });
  });
  const doRegister = run(async () => {
    await register({ name: form.name, email: form.email, countryCode: form.countryCode, phone: form.phone, password: form.password });
    goTo(next, { replace: true });
  });
  const sendOtp = run(async () => {
    const res = await api.auth.sendOtp({ countryCode: form.countryCode, phone: form.phone });
    setOtpSent(res);
  });
  const doVerify = run(async () => {
    await verifyOtp({ countryCode: form.countryCode, phone: form.phone, code: form.code });
    goTo(next, { replace: true });
  });

  const switchMode = (m) => {
    setMode(m);
    setError('');
  };

  return (
    <AuthShell title={step === 'register' ? 'Create your account' : 'Welcome back'} subtitle="Log in to place orders, track progress and chat with your writer.">
      {otpAvailable && (
      <div className="segmented" role="tablist" aria-label="Login method">
        <button type="button" role="tab" aria-selected={mode === 'email'} className={mode === 'email' ? 'active' : ''} onClick={() => switchMode('email')}>
          Email
        </button>
        <button type="button" role="tab" aria-selected={mode === 'otp'} className={mode === 'otp' ? 'active' : ''} onClick={() => switchMode('otp')}>
          Mobile OTP
        </button>
      </div>
      )}

      {error && <Alert tone="error">{error}</Alert>}

      {mode === 'email' && step === 'email' && (
        <form onSubmit={checkEmail} className="auth-form">
          <Field label="Email address" htmlFor="l-email">
            <input id="l-email" type="email" className="form-control" value={form.email} onChange={set('email')} required autoComplete="email" autoFocus />
          </Field>
          <button type="submit" className="btn btn-accent btn-block" disabled={busy}>
            {busy ? 'Checking…' : 'Continue'}
          </button>
        </form>
      )}

      {mode === 'email' && step === 'password' && (
        <form onSubmit={doLogin} className="auth-form">
          <p className="auth-email">
            {form.email}{' '}
            <button type="button" className="link-btn" onClick={() => { setStep('email'); setError(''); }}>
              Change
            </button>
          </p>
          <Field label="Password" htmlFor="l-password">
            <PasswordInput id="l-password" className="form-control" value={form.password} onChange={set('password')} required autoComplete="current-password" autoFocus />
          </Field>
          <button type="submit" className="btn btn-accent btn-block" disabled={busy}>
            {busy ? 'Logging in…' : 'Log in'}
          </button>
          <Link to="/forgot-password" className="link-btn auth-forgot">
            Forgot password?
          </Link>
        </form>
      )}

      {mode === 'email' && step === 'register' && (
        <form onSubmit={doRegister} className="auth-form">
          <p className="auth-email">
            New here: {form.email}{' '}
            <button type="button" className="link-btn" onClick={() => { setStep('email'); setError(''); }}>
              Change
            </button>
          </p>
          <Field label="Your name" htmlFor="l-name">
            <input id="l-name" className="form-control" value={form.name} onChange={set('name')} required autoComplete="name" autoFocus />
          </Field>
          <Field label="Mobile number" htmlFor="l-phone">
            <div className="phone-input">
              <CountryCodeSelect value={form.countryCode} onChange={(v) => setForm((f) => ({ ...f, countryCode: v }))} />
              <input id="l-phone" type="tel" className="form-control" value={form.phone} onChange={set('phone')} autoComplete="tel-national" />
            </div>
          </Field>
          <Field label="Create a password" htmlFor="l-new-password" hint="At least 8 characters.">
            <PasswordInput id="l-new-password" className="form-control" value={form.password} onChange={set('password')} required autoComplete="new-password" />
          </Field>
          <button type="submit" className="btn btn-accent btn-block" disabled={busy}>
            {busy ? 'Creating account…' : 'Create account'}
          </button>
        </form>
      )}

      {mode === 'otp' && otpAvailable && (
        <form onSubmit={otpSent ? doVerify : sendOtp} className="auth-form">
          <Field label="Mobile number" htmlFor="l-otp-phone">
            <div className="phone-input">
              <CountryCodeSelect value={form.countryCode} onChange={(v) => setForm((f) => ({ ...f, countryCode: v }))} />
              <input id="l-otp-phone" type="tel" className="form-control" value={form.phone} onChange={set('phone')} required autoComplete="tel-national" disabled={Boolean(otpSent)} />
            </div>
          </Field>
          {otpSent && (
            <>
              <Field label={`Code sent to ${otpSent.to}`} htmlFor="l-code">
                <input id="l-code" className="form-control" inputMode="numeric" autoComplete="one-time-code" value={form.code} onChange={set('code')} required autoFocus />
              </Field>
            </>
          )}
          <button type="submit" className="btn btn-accent btn-block" disabled={busy}>
            {busy ? 'Please wait…' : otpSent ? 'Verify and log in' : 'Send code'}
          </button>
          {otpSent && (
            <button type="button" className="link-btn" onClick={() => { setOtpSent(null); setError(''); }}>
              Use a different number
            </button>
          )}
        </form>
      )}

      <p className="auth-switch">
        New to Assignment Help? <Link to={`/register?next=${encodeURIComponent(next)}`}>Create an account</Link>
      </p>
    </AuthShell>
  );
}
