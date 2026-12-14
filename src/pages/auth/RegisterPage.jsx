import { useEffect, useState } from 'react';
import PasswordInput from '../../components/PasswordInput.jsx';
import { Link, Redirect, goTo, useClientSearchParams } from '../../lib/navigation.jsx';
import { errorMessage } from '../../api/errors.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import { safeNext } from '../../auth/redirect.js';
import usePageTitle from '../../hooks/usePageTitle.js';
import { Field, Alert, CountryCodeSelect } from '../../components/ui.jsx';
import AuthShell from './AuthShell.jsx';
import { readSession, removeSession } from '../../lib/storage.js';

const REQUEST_PREFILL_KEY = 'iah-registration-prefill';

export default function RegisterPage() {
  usePageTitle('Create an account');
  const { user, register } = useAuth();
  const [params] = useClientSearchParams();
  const next = safeNext(params.get('next'));
  const [form, setForm] = useState(() => ({
    name: '',
    email: '',
    countryCode: '+91',
    phone: '',
    password: '',
    confirm: '',
    agree: false,
    ...readSession(REQUEST_PREFILL_KEY),
  }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => removeSession(REQUEST_PREFILL_KEY), []);

  if (user) return <Redirect to={next} />;
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirm) return setError('The two passwords do not match.');
    if (!form.agree) return setError('Please accept the terms and privacy policy.');
    setBusy(true);
    try {
      await register({ name: form.name, email: form.email, countryCode: form.countryCode, phone: form.phone, password: form.password });
      goTo(next, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
    return undefined;
  };

  return (
    <AuthShell title="Create your account" subtitle="It takes less than a minute.">
      {error && <Alert tone="error">{error}</Alert>}
      <form onSubmit={submit} className="auth-form" noValidate>
        <Field label="Your name" htmlFor="r-name">
          <input id="r-name" className="form-control" value={form.name} onChange={set('name')} required autoComplete="name" />
        </Field>
        <Field label="Email address" htmlFor="r-email">
          <input id="r-email" type="email" className="form-control" value={form.email} onChange={set('email')} required autoComplete="email" />
        </Field>
        <Field label="Mobile number" htmlFor="r-phone">
          <div className="phone-input">
            <CountryCodeSelect value={form.countryCode} onChange={(v) => setForm((f) => ({ ...f, countryCode: v }))} />
            <input id="r-phone" type="tel" className="form-control" value={form.phone} onChange={set('phone')} autoComplete="tel-national" />
          </div>
        </Field>
        <div className="form-row">
          <Field label="Password" htmlFor="r-password" hint="At least 8 characters.">
            <PasswordInput id="r-password" className="form-control" value={form.password} onChange={set('password')} required autoComplete="new-password" />
          </Field>
          <Field label="Confirm password" htmlFor="r-confirm">
            <PasswordInput id="r-confirm" className="form-control" value={form.confirm} onChange={set('confirm')} required autoComplete="new-password" />
          </Field>
        </div>
        <label className="checkbox-line">
          <input type="checkbox" checked={form.agree} onChange={set('agree')} /> I agree to the <Link to="/terms-conditions">Terms</Link> and{' '}
          <Link to="/privacy-policy">Privacy Policy</Link>
        </label>
        <button type="submit" className="btn btn-accent btn-block" disabled={busy}>
          {busy ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p className="auth-switch">
        Already have an account? <Link to={`/login?next=${encodeURIComponent(next)}`}>Log in</Link>
      </p>
    </AuthShell>
  );
}
