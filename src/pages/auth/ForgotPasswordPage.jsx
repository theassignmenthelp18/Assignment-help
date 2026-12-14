import { useState } from 'react';
import { Link } from '../../lib/navigation.jsx';
import api from '../../api/index.js';
import { errorMessage } from '../../api/errors.js';
import useApi from '../../hooks/useApi.js';
import usePageTitle from '../../hooks/usePageTitle.js';
import { contact } from '../../data/siteData.js';
import { Field, Alert } from '../../components/ui.jsx';
import AuthShell from './AuthShell.jsx';

export default function ForgotPasswordPage() {
  usePageTitle('Forgot password');
  const { data: settings } = useApi(() => api.meta.config(), []);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      setResult(await api.auth.forgotPassword(email));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  // Reset links are sent by email; until email is set up, support resets passwords.
  if (settings && !settings.passwordReset) {
    return (
      <AuthShell title="Reset your password" subtitle="Our support team will help you get back into your account.">
        <Alert tone="info">
          Email us at <a href={`mailto:${contact.email}`}>{contact.email}</a> or message us on <a href={contact.whatsappHref}>WhatsApp</a> from the
          email or phone number on your account, and we will reset your password.
        </Alert>
        <p className="auth-switch">
          Remembered it? <Link to="/login">Back to login</Link>
        </p>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Reset your password" subtitle="Enter your email and we will send you a link to choose a new password.">
      {error && <Alert tone="error">{error}</Alert>}
      {result ? (
        <Alert tone="success">{result.message} The link works for one hour; check your spam folder if you cannot find it.</Alert>
      ) : (
        <form onSubmit={submit} className="auth-form">
          <Field label="Email address" htmlFor="f-email">
            <input id="f-email" type="email" className="form-control" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
          </Field>
          <button type="submit" className="btn btn-accent btn-block" disabled={busy}>
            {busy ? 'Sending…' : 'Send reset link'}
          </button>
        </form>
      )}
      <p className="auth-switch">
        Remembered it? <Link to="/login">Back to login</Link>
      </p>
    </AuthShell>
  );
}
