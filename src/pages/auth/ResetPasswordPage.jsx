import { useState } from 'react';
import PasswordInput from '../../components/PasswordInput.jsx';
import { useSearchParams } from 'react-router-dom';
import { Link } from '../../lib/navigation.jsx';
import api from '../../api/index.js';
import { errorMessage } from '../../api/errors.js';
import usePageTitle from '../../hooks/usePageTitle.js';
import { Field, Alert } from '../../components/ui.jsx';
import AuthShell from './AuthShell.jsx';

export default function ResetPasswordPage() {
  usePageTitle('Choose a new password');
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState('');
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirm) {
      setError('The two passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const res = await api.auth.resetPassword({ token, password: form.password });
      setDone(res.message);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Choose a new password">
      {!token && <Alert tone="error">This reset link is missing its token. Please request a new one.</Alert>}
      {error && <Alert tone="error">{error}</Alert>}
      {done ? (
        <>
          <Alert tone="success">{done}</Alert>
          <Link to="/login" className="btn btn-accent btn-block">
            Log in
          </Link>
        </>
      ) : (
        <form onSubmit={submit} className="auth-form">
          <Field label="New password" htmlFor="p-new" hint="At least 8 characters.">
            <PasswordInput id="p-new" className="form-control" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} required autoComplete="new-password" />
          </Field>
          <Field label="Confirm new password" htmlFor="p-confirm">
            <PasswordInput id="p-confirm" className="form-control" value={form.confirm} onChange={(e) => setForm((f) => ({ ...f, confirm: e.target.value }))} required autoComplete="new-password" />
          </Field>
          <button type="submit" className="btn btn-accent btn-block" disabled={busy || !token}>
            {busy ? 'Saving…' : 'Save new password'}
          </button>
        </form>
      )}
      <p className="auth-switch">
        <Link to="/forgot-password">Request a new link</Link>
      </p>
    </AuthShell>
  );
}
