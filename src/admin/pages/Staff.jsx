import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FaUserPlus } from 'react-icons/fa';
import useApi from '../../hooks/useApi.js';
import { adminApi } from '../api.js';
import { useStaff } from '../auth.jsx';
import { PageHeader, Card, Badge, Loading, ErrorBox, Field, ConfirmButton, useAction, relative } from '../ui.jsx';

export default function Staff() {
  const { user: me } = useStaff();
  const { data, error, reload } = useApi((opts) => adminApi.staff(opts), []);
  const [email, setEmail] = useState('');
  const [busy, run] = useAction();

  const add = async (e) => {
    e.preventDefault();
    const r = await run('add', () => adminApi.addStaff(email.trim()), `${email.trim()} now has staff access`);
    if (r) {
      setEmail('');
      reload();
    }
  };

  return (
    <>
      <PageHeader title="Staff" subtitle="People who can use this panel. They log in with their normal website account." />
      <div className="a-detail">
        <div className="a-detail-main">
          <Card title="Team">
            {error && !data ? (
              <ErrorBox error={error} onRetry={reload} />
            ) : !data ? (
              <Loading />
            ) : (
              <ul className="a-people">
                {data.members.map((m) => (
                  <li key={m.id}>
                    <span className="a-avatar" aria-hidden="true">
                      {(m.name || '?').charAt(0).toUpperCase()}
                    </span>
                    <div className="a-people-main">
                      <span className="a-title-row">
                        <Link to={`/customers/${m.id}`} className="a-strong-link">
                          {m.name}
                        </Link>
                        {m.owner ? <Badge tone="brand">Owner</Badge> : <Badge>Staff</Badge>}
                        {m.id === me.id && <Badge tone="neutral">You</Badge>}
                        {m.disabled && <Badge tone="critical">Disabled</Badge>}
                      </span>
                      <small>
                        {m.email} · {m.lastLoginAt ? `last login ${relative(m.lastLoginAt)}` : 'never logged in'}
                      </small>
                    </div>
                    {!m.owner && m.id !== me.id && (
                      <ConfirmButton
                        className="a-btn a-btn-ghost"
                        question={`Remove ${m.name}'s staff access?`}
                        confirmLabel="Remove"
                        onConfirm={async () => {
                          const r = await run(`remove-${m.id}`, () => adminApi.removeStaff(m.id), `${m.name} no longer has staff access`);
                          if (r) reload();
                        }}
                      >
                        Remove access
                      </ConfirmButton>
                    )}
                  </li>
                ))}
                {data.pendingOwners.map((o) => (
                  <li key={o.email} className="is-muted">
                    <span className="a-avatar" aria-hidden="true">
                      {o.email.charAt(0).toUpperCase()}
                    </span>
                    <div className="a-people-main">
                      <span className="a-title-row">
                        <strong>{o.email}</strong>
                        <Badge tone="brand">Owner</Badge>
                        <Badge tone="warning">{o.registered ? 'Email not confirmed' : 'No account yet'}</Badge>
                      </span>
                      <small>
                        Listed in ADMIN_EMAILS. Owner access starts once the email is confirmed: “Forgot password” on the website (the emailed link confirms
                        it), or <code>npm run create-admin -- {o.email}</code> on the server.
                      </small>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
        <aside className="a-detail-side">
          <Card title="Add a team member">
            <form onSubmit={add} className="a-form">
              <Field label="Their account email" htmlFor="s-email" hint="They must register on the website first.">
                <input id="s-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="name@example.com" />
              </Field>
              <button type="submit" className="a-btn a-btn-primary a-btn-block" disabled={!email.trim() || busy === 'add'}>
                <FaUserPlus aria-hidden="true" /> {busy === 'add' ? 'Adding…' : 'Give staff access'}
              </button>
            </form>
          </Card>
          <Card title="About access">
            <ul className="a-bullets">
              <li>
                <strong>Owners</strong> are set with <code>ADMIN_EMAILS</code> on the server and need a confirmed email. They cannot be removed or disabled
                here.
              </li>
              <li>
                A first login (or a lost password) can be made on the server with <code>npm run create-admin -- email</code>.
              </li>
              <li>
                <strong>Staff</strong> added here can do everything in this panel, except remove owners.
              </li>
              <li>Removing access logs the person out straight away.</li>
              <li>Every change made in the panel is recorded in the Activity log.</li>
            </ul>
          </Card>
        </aside>
      </div>
    </>
  );
}
