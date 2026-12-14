import { FaEnvelope, FaDownload, FaCheckCircle, FaExclamationTriangle } from 'react-icons/fa';
import useApi from '../../hooks/useApi.js';
import { adminApi } from '../api.js';
import { fileSize } from '../../lib/format.js';
import { PageHeader, Card, Loading, ErrorBox, useAction } from '../ui.jsx';

function Status({ ok, children }) {
  return (
    <span className={`a-check ${ok ? 'tone-good' : 'tone-warning'}`}>
      {ok ? <FaCheckCircle aria-hidden="true" /> : <FaExclamationTriangle aria-hidden="true" />} {children}
    </span>
  );
}

function uptime(seconds) {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return d ? `${d} d ${h} h` : h ? `${h} h ${m} min` : `${m} min`;
}

const EXPORTS = [
  ['orders', 'Orders', 'Every order with status, totals, customer and writer.'],
  ['customers', 'Customers', 'Accounts with orders, amount paid and wallet balance.'],
  ['payments', 'Payments', 'Every payment attempt with provider, method and reference.'],
  ['leads', 'Inbox requests', 'Callback, WhatsApp, contact and offer requests with your notes.'],
];

export default function Settings() {
  const { data: s, error, reload } = useApi((opts) => adminApi.settings(opts), []);
  const [busy, run] = useAction();

  if (error && !s) return <ErrorBox error={error} onRetry={reload} />;
  if (!s) return <Loading />;

  return (
    <>
      <PageHeader title="Settings" subtitle="How the website is set up. These are changed in the server’s environment settings (.env)." />
      <div className="a-grid-2">
        <Card title="Website">
          <dl className="a-dl a-dl-stack">
            <div>
              <dt>Name</dt>
              <dd>{s.siteName}</dd>
            </div>
            <div>
              <dt>Address (PUBLIC_URL)</dt>
              <dd>{s.publicUrl}</dd>
            </div>
            <div>
              <dt>Mode</dt>
              <dd>
                <Status ok={s.runtime.mode === 'production'}>{s.runtime.mode === 'production' ? 'Production' : 'Development'}</Status>
              </dd>
            </div>
            <div>
              <dt>Server</dt>
              <dd>
                Node {s.runtime.node}, running for {uptime(s.runtime.uptimeSeconds)}
              </dd>
            </div>
          </dl>
        </Card>

        <Card title="Online payments">
          <dl className="a-dl a-dl-stack">
            <div>
              <dt>Provider</dt>
              <dd>
                {s.payments ? (
                  <Status ok>{s.payments === 'stripe' ? 'Stripe' : 'Razorpay'} is taking payments</Status>
                ) : (
                  <Status ok={false}>Not set up: customers cannot pay online</Status>
                )}
              </dd>
            </div>
          </dl>
          <p className="a-hint">
            Set <code>STRIPE_SECRET_KEY</code> or <code>RAZORPAY_KEY_ID</code> and <code>RAZORPAY_KEY_SECRET</code>. Payments made another way can be
            recorded on the order with “Mark as paid”.
          </p>
        </Card>

        <Card title="Email">
          <dl className="a-dl a-dl-stack">
            <div>
              <dt>Sending</dt>
              <dd>{s.mail.ready ? <Status ok>Working, from {s.mail.from}</Status> : <Status ok={false}>Not set up (RESEND_API_KEY, MAIL_FROM)</Status>}</dd>
            </div>
            <div>
              <dt>Staff alerts go to</dt>
              <dd>{s.staffEmail || 'Not set (STAFF_EMAIL)'}</dd>
            </div>
          </dl>
          <button
            type="button"
            className="a-btn"
            disabled={!s.mail.ready || busy === 'mail'}
            onClick={() => run('mail', () => adminApi.testEmail(), (r) => r.message)}
          >
            <FaEnvelope aria-hidden="true" /> {busy === 'mail' ? 'Sending…' : 'Send me a test email'}
          </button>
        </Card>

        <Card title="Text messages (SMS)">
          <dl className="a-dl a-dl-stack">
            <div>
              <dt>Sending</dt>
              <dd>
                {s.sms.ready ? <Status ok>Working, from {s.sms.from}</Status> : <Status ok={false}>Not set up: phone sign-in codes are off</Status>}
              </dd>
            </div>
          </dl>
          <p className="a-hint">
            Uses Twilio: <code>TWILIO_ACCOUNT_SID</code>, <code>TWILIO_AUTH_TOKEN</code> and <code>TWILIO_FROM</code>.
          </p>
        </Card>

        <Card title="Owners">
          <p className="a-hint">
            Set with <code>ADMIN_EMAILS</code>. Owners always have staff access.
          </p>
          <ul className="a-plain">
            {s.owners.length ? s.owners.map((o) => <li key={o}>{o}</li>) : <li className="a-muted">None set</li>}
          </ul>
        </Card>

        <Card title="Storage">
          <dl className="a-dl a-dl-stack">
            <div>
              <dt>Data folder</dt>
              <dd className="a-mono a-break">{s.storage.dataDir}</dd>
            </div>
            <div>
              <dt>Database</dt>
              <dd>{fileSize(s.storage.database)}</dd>
            </div>
            <div>
              <dt>Uploaded files</dt>
              <dd>
                {fileSize(s.storage.uploads)} ({s.counts.files} file{s.counts.files === 1 ? '' : 's'})
              </dd>
            </div>
            <div>
              <dt>Records</dt>
              <dd>
                {s.counts.accounts} accounts · {s.counts.orders} orders · {s.counts.writers} writers · {s.counts.coupons} coupons
              </dd>
            </div>
          </dl>
          <p className="a-hint">Back up the data folder regularly: it holds the database and every uploaded file.</p>
        </Card>
      </div>

      <Card title="Download data (CSV)">
        <ul className="a-exports">
          {EXPORTS.map(([kind, title, text]) => (
            <li key={kind}>
              <div>
                <strong>{title}</strong>
                <small>{text}</small>
              </div>
              <a className="a-btn" href={adminApi.exportUrl(kind)} download>
                <FaDownload aria-hidden="true" /> Download
              </a>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
