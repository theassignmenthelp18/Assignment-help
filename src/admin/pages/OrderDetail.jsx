import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FaDownload, FaUpload, FaPaperPlane, FaCheck, FaTrash, FaStickyNote } from 'react-icons/fa';
import useApi from '../../hooks/useApi.js';
import { adminApi } from '../api.js';
import { fileSize } from '../../lib/format.js';
import { downloadFile } from '../../lib/download.js';
import {
  PageHeader,
  Card,
  StatusBadge,
  Badge,
  Loading,
  ErrorBox,
  Dialog,
  Field,
  ConfirmButton,
  FormError,
  useAction,
  STATUS_LABELS,
  money,
  dateTime,
  relative,
} from '../ui.jsx';

const SENDERS = { customer: 'Customer', support: 'Support team', writer: 'Writer' };
const PROVIDERS = { stripe: 'Stripe', razorpay: 'Razorpay', manual: 'Recorded by staff' };
const PAYMENT_STATUS = {
  paid: ['good', 'Paid'],
  created: ['neutral', 'Started, not completed'],
  failed: ['critical', 'Failed'],
};

const pad = (n) => String(n).padStart(2, '0');
/** ISO time -> value for <input type="datetime-local"> in the browser's time zone. */
function toLocalInput(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function OrderDetail() {
  const { orderId } = useParams();
  const { data: order, error, reload, setData } = useApi((opts) => adminApi.order(orderId, opts), [orderId]);
  const [payOpen, setPayOpen] = useState(false);

  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!order) return <Loading />;

  const canMarkPaid = !order.paidAt && order.status !== 'cancelled';

  return (
    <>
      <PageHeader
        back={{ to: '/orders', label: 'Orders' }}
        title={
          <span className="a-title-row">
            Order {order.id} <StatusBadge status={order.status} />
            {order.overdue && <Badge tone="critical">Overdue</Badge>}
          </span>
        }
        subtitle={`${order.service} · ${order.subject} · placed ${dateTime(order.createdAt)}`}
        actions={
          canMarkPaid && (
            <button type="button" className="a-btn a-btn-primary" onClick={() => setPayOpen(true)}>
              <FaCheck aria-hidden="true" /> Mark as paid
            </button>
          )
        }
      />

      <div className="a-detail">
        <div className="a-detail-main">
          <OrderInfo order={order} />
          <Messages order={order} onChange={setData} />
          <Files order={order} onChange={setData} />
          <History order={order} />
        </div>
        <aside className="a-detail-side">
          <Progress order={order} onChange={setData} />
          <CustomerCard order={order} />
          <PriceCard order={order} onMarkPaid={canMarkPaid ? () => setPayOpen(true) : null} />
          <Notes order={order} onChange={setData} />
        </aside>
      </div>

      <MarkPaidDialog order={order} open={payOpen} onClose={() => setPayOpen(false)} onDone={setData} />
    </>
  );
}

function OrderInfo({ order }) {
  const rows = [
    ['Service', order.service],
    ['Subject', order.subject],
    ['Academic level', order.level],
    ['Length', `${order.pages} page${order.pages === 1 ? '' : 's'} (about ${order.words} words)`],
    ['Turnaround', order.urgency],
    ['Deadline', order.paidAt ? `${dateTime(order.deadline)} (${relative(order.deadline)})` : 'Set when the order is paid'],
    ['Coupon', order.coupon ? `${order.coupon.code} (${order.coupon.percent}% off)` : 'None'],
  ];
  return (
    <Card title="Order details">
      <dl className="a-dl">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v || '—'}</dd>
          </div>
        ))}
      </dl>
      <h3 className="a-h3">Topic</h3>
      <p className="a-prose">{order.topic || <span className="a-muted">No topic given.</span>}</p>
      <h3 className="a-h3">Instructions</h3>
      <p className="a-prose a-pre">{order.instructions || <span className="a-muted">No instructions given.</span>}</p>
    </Card>
  );
}

function Progress({ order, onChange }) {
  const { data: writers } = useApi((opts) => adminApi.writers(opts), []);
  const [status, setStatus] = useState(order.status);
  const [writer, setWriter] = useState(order.writer?.slug || '');
  const [deadline, setDeadline] = useState(toLocalInput(order.deadline));
  const [busy, run] = useAction();

  useEffect(() => {
    setStatus(order.status);
    setWriter(order.writer?.slug || '');
    setDeadline(toLocalInput(order.deadline));
  }, [order.status, order.writer?.slug, order.deadline]);

  const changes = {};
  if (status !== order.status) changes.status = status;
  if (writer !== (order.writer?.slug || '')) changes.writer = writer;
  if (deadline && deadline !== toLocalInput(order.deadline)) changes.deadline = new Date(deadline).toISOString();
  const dirty = Object.keys(changes).length > 0;
  const options = (writers?.items || []).filter((w) => w.active || w.slug === order.writer?.slug);

  const save = async (e) => {
    e.preventDefault();
    const next = await run('save', () => adminApi.updateOrder(order.id, changes), 'Order updated');
    if (next) onChange(next);
  };

  return (
    <Card title="Progress">
      <form onSubmit={save} className="a-form">
        <Field label="Status" htmlFor="o-status" hint={status !== order.status ? 'The customer gets an email and a message about this change.' : null}>
          <select id="o-status" value={status} onChange={(e) => setStatus(e.target.value)}>
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Writer" htmlFor="o-writer">
          <select id="o-writer" value={writer} onChange={(e) => setWriter(e.target.value)}>
            <option value="">Not assigned</option>
            {order.writer && !options.some((w) => w.slug === order.writer.slug) && <option value={order.writer.slug || ''}>{order.writer.name}</option>}
            {options.map((w) => (
              <option key={w.slug} value={w.slug}>
                {w.name} · {w.subject}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Deadline" htmlFor="o-deadline" hint="Your local time.">
          <input id="o-deadline" type="datetime-local" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
        </Field>
        <button type="submit" className="a-btn a-btn-primary a-btn-block" disabled={!dirty || busy === 'save'}>
          {busy === 'save' ? 'Saving…' : 'Save changes'}
        </button>
      </form>
    </Card>
  );
}

function CustomerCard({ order }) {
  const c = order.customer;
  return (
    <Card title="Customer">
      <p className="a-person">
        <Link to={`/customers/${c.id}`} className="a-strong-link">
          {c.name}
        </Link>
        {c.disabled && <Badge tone="critical">Disabled</Badge>}
      </p>
      <ul className="a-plain">
        {c.email && (
          <li>
            <a href={`mailto:${c.email}`}>{c.email}</a>
          </li>
        )}
        {c.phone && (
          <li>
            <a href={`tel:${c.countryCode}${c.phone}`}>
              {c.countryCode} {c.phone}
            </a>
          </li>
        )}
        <li>
          <Link to={`/orders?customer=${c.id}`}>
            {c.orders} order{c.orders === 1 ? '' : 's'} in total
          </Link>
        </li>
      </ul>
    </Card>
  );
}

function PriceCard({ order, onMarkPaid }) {
  const p = order.price || {};
  const paid = order.payments.filter((x) => x.status === 'paid');
  return (
    <Card title="Price and payment">
      <dl className="a-dl a-dl-tight">
        <div>
          <dt>
            {p.pages} × {money(p.perPage)}
          </dt>
          <dd>{money(p.subtotal)}</dd>
        </div>
        {p.discount > 0 && (
          <div>
            <dt>Discount ({p.couponPercent}%)</dt>
            <dd>− {money(p.discount)}</dd>
          </div>
        )}
        {p.walletUsed > 0 && (
          <div>
            <dt>Paid from wallet</dt>
            <dd>− {money(p.walletUsed)}</dd>
          </div>
        )}
        <div className="a-dl-total">
          <dt>Total</dt>
          <dd>{money(p.total)}</dd>
        </div>
      </dl>
      {order.paidAt ? (
        <p className="a-paid">
          <FaCheck aria-hidden="true" /> Paid {dateTime(order.paidAt)}
        </p>
      ) : (
        <p className="a-unpaid">
          Not paid yet.
          {onMarkPaid && (
            <button type="button" className="a-link-btn" onClick={onMarkPaid}>
              Mark as paid
            </button>
          )}
        </p>
      )}
      {order.payments.length > 0 && (
        <>
          <h3 className="a-h3">Payment attempts</h3>
          <ul className="a-payments">
            {order.payments.map((x) => {
              const [tone, label] = PAYMENT_STATUS[x.status] || ['neutral', x.status];
              return (
                <li key={x.id}>
                  <div>
                    <strong>{money(x.amount)}</strong> <Badge tone={tone}>{label}</Badge>
                  </div>
                  <small>
                    {PROVIDERS[x.provider] || x.provider}
                    {x.method ? ` · ${x.method}` : ''}
                    {x.reference ? ` · ref ${x.reference}` : ''}
                  </small>
                  <small>
                    {dateTime(x.paidAt || x.createdAt)}
                    {x.recordedBy ? ` · by ${x.recordedBy}` : ''}
                  </small>
                  {x.note && <small className="a-pre">{x.note}</small>}
                </li>
              );
            })}
          </ul>
        </>
      )}
      {paid.length > 1 && <p className="a-form-error">This order has more than one completed payment. Check for a double charge.</p>}
    </Card>
  );
}

function Messages({ order, onChange }) {
  const [text, setText] = useState('');
  const [as, setAs] = useState('support');
  const [busy, run] = useAction();
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'nearest' });
  }, [order.messages.length]);

  const send = async (e) => {
    e.preventDefault();
    const next = await run('send', () => adminApi.sendMessage(order.id, { text: text.trim(), as }), 'Message sent. The customer was emailed.');
    if (next) {
      onChange(next);
      setText('');
    }
  };

  return (
    <Card title={`Messages (${order.messages.length})`}>
      {order.messages.length ? (
        <ol className="a-thread">
          {order.messages.map((m) => (
            <li key={m.id} className={`a-msg from-${m.from}`}>
              <div className="a-msg-meta">
                <strong>{m.from === 'writer' && order.writer ? `${order.writer.name} (writer)` : SENDERS[m.from] || m.from}</strong>
                <time dateTime={m.at} title={dateTime(m.at)}>
                  {relative(m.at)}
                </time>
              </div>
              <p className="a-pre">{m.text}</p>
            </li>
          ))}
          <li ref={endRef} aria-hidden="true" className="a-thread-end" />
        </ol>
      ) : (
        <p className="a-muted">No messages yet.</p>
      )}
      <form onSubmit={send} className="a-composer">
        <label htmlFor="o-msg" className="a-visually-hidden">
          Message to the customer
        </label>
        <textarea id="o-msg" rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write to the customer…" maxLength={2000} />
        <div className="a-composer-row">
          <label className="a-select-inline">
            <span>Send as</span>
            <select value={as} onChange={(e) => setAs(e.target.value)}>
              <option value="support">Support team</option>
              <option value="writer">{order.writer ? `${order.writer.name} (writer)` : 'The writer'}</option>
            </select>
          </label>
          <button type="submit" className="a-btn a-btn-primary" disabled={!text.trim() || busy === 'send'}>
            <FaPaperPlane aria-hidden="true" /> {busy === 'send' ? 'Sending…' : 'Send'}
          </button>
        </div>
      </form>
    </Card>
  );
}

function Files({ order, onChange }) {
  const [busy, run] = useAction();
  const inputRef = useRef(null);
  const [chosen, setChosen] = useState([]);
  const fromCustomer = order.files.filter((f) => f.kind !== 'deliverable');
  const finished = order.files.filter((f) => f.kind === 'deliverable');

  const upload = async () => {
    const next = await run('upload', () => adminApi.uploadDeliverables(order.id, chosen), 'Uploaded. The customer was told their work is ready.');
    if (next) {
      onChange(next);
      setChosen([]);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const download = async (file) => {
    await run(`dl:${file.id}`, async () => {
      const res = await fetch(adminApi.fileUrl(order.id, file.id), { credentials: 'same-origin' });
      if (!res.ok) {
        let message = 'This file is no longer available.';
        try {
          const data = await res.json();
          if (data?.message) message = data.message;
        } catch {
          /* ignore non-JSON errors */
        }
        throw new Error(message);
      }
      const blob = await res.blob();
      downloadFile(URL.createObjectURL(blob), file.name);
    });
  };

  const list = (files, empty, canDelete) =>
    files.length ? (
      <ul className="a-files">
        {files.map((f) => {
          const missing = f.available === false;
          return (
            <li key={f.id}>
              <a
                href={adminApi.fileUrl(order.id, f.id)}
                className="a-file-link"
                onClick={(e) => {
                  e.preventDefault();
                  download(f);
                }}
              >
                <FaDownload aria-hidden="true" />
                <span>{busy === `dl:${f.id}` ? `Downloading ${f.name}…` : f.name}</span>
              </a>
              {missing && <Badge tone="warning">File missing</Badge>}
              <small>
                {fileSize(f.size)} · {relative(f.uploadedAt)}
              </small>
              {(canDelete || missing) && (
                <ConfirmButton
                  className="a-btn a-btn-icon a-btn-ghost"
                  question="Remove this file?"
                  confirmLabel="Remove"
                  title={`Remove ${f.name}`}
                  onConfirm={async () => {
                    const next = await run('delete', () => adminApi.deleteFile(order.id, f.id), 'File removed');
                    if (next) onChange(next);
                  }}
                >
                  <FaTrash aria-label={`Remove ${f.name}`} />
                </ConfirmButton>
              )}
            </li>
          );
        })}
      </ul>
    ) : (
      <p className="a-muted">{empty}</p>
    );

  return (
    <Card title="Files">
      <div className="a-grid-2 a-grid-tight">
        <div>
          <h3 className="a-h3">From the customer</h3>
          {list(fromCustomer, 'The customer has not attached any files.', false)}
        </div>
        <div>
          <h3 className="a-h3">Finished work</h3>
          {list(finished, 'Nothing delivered yet.', true)}
          <div className="a-upload">
            <label htmlFor="o-files" className="a-btn">
              <FaUpload aria-hidden="true" /> Choose files
            </label>
            <input
              id="o-files"
              ref={inputRef}
              type="file"
              multiple
              className="a-visually-hidden"
              onChange={(e) => setChosen([...e.target.files])}
            />
            {chosen.length > 0 && (
              <>
                <span className="a-upload-names">{chosen.map((f) => f.name).join(', ')}</span>
                <button type="button" className="a-btn a-btn-primary" onClick={upload} disabled={busy === 'upload'}>
                  {busy === 'upload' ? 'Uploading…' : `Upload ${chosen.length} file${chosen.length === 1 ? '' : 's'}`}
                </button>
              </>
            )}
          </div>
          <small className="a-hint">The customer is emailed when you upload. Up to 10 files at a time, 25 MB each.</small>
        </div>
      </div>
    </Card>
  );
}

function Notes({ order, onChange }) {
  const [text, setText] = useState('');
  const [busy, run] = useAction();
  const add = async (e) => {
    e.preventDefault();
    const next = await run('note', () => adminApi.addNote(order.id, text.trim()), 'Note saved');
    if (next) {
      onChange(next);
      setText('');
    }
  };
  return (
    <Card title="Internal notes" className="a-notes-card">
      <p className="a-hint">Only staff can see these.</p>
      <form onSubmit={add} className="a-form">
        <label htmlFor="o-note" className="a-visually-hidden">
          New note
        </label>
        <textarea id="o-note" rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a note for the team…" maxLength={2000} />
        <button type="submit" className="a-btn" disabled={!text.trim() || busy === 'note'}>
          <FaStickyNote aria-hidden="true" /> {busy === 'note' ? 'Saving…' : 'Add note'}
        </button>
      </form>
      {order.notes.length > 0 && (
        <ul className="a-notes">
          {order.notes.map((n) => (
            <li key={n.id}>
              <p className="a-pre">{n.text}</p>
              <small>
                {n.author} · <time title={dateTime(n.at)}>{relative(n.at)}</time>
              </small>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function History({ order }) {
  return (
    <Card title="History">
      <div className="a-grid-2 a-grid-tight">
        <div>
          <h3 className="a-h3">Status changes</h3>
          <ol className="a-steps">
            {order.timeline.map((t, i) => (
              <li key={`${t.status}-${t.at}-${i}`}>
                <StatusBadge status={t.status} />
                <small>{dateTime(t.at)}</small>
              </li>
            ))}
          </ol>
        </div>
        <div>
          <h3 className="a-h3">Staff actions</h3>
          {order.activity.length ? (
            <ul className="a-activity">
              {order.activity.map((a) => (
                <li key={a.id}>
                  <span>{a.summary}</span>
                  <small>
                    {a.actor} · {dateTime(a.at)}
                  </small>
                </li>
              ))}
            </ul>
          ) : (
            <p className="a-muted">No staff changes yet.</p>
          )}
        </div>
      </div>
    </Card>
  );
}

function MarkPaidDialog({ order, open, onClose, onDone }) {
  const [method, setMethod] = useState(order.paymentMethods[0]);
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');
  const [busy, run, error] = useAction({ inline: true });

  const submit = async (e) => {
    e.preventDefault();
    const next = await run('pay', () => adminApi.markPaid(order.id, { method, reference: reference.trim(), note: note.trim() }), `Order ${order.id} marked as paid`);
    if (next) {
      onDone(next);
      onClose();
      setReference('');
      setNote('');
    }
  };

  return (
    <Dialog open={open} title={`Mark ${order.id} as paid`} onClose={onClose}>
      <form onSubmit={submit} className="a-form">
        <p>
          Use this when the customer paid <strong>{money(order.price.total)}</strong> outside the website. The order moves to <em>In progress</em>, the
          deadline starts now and the customer is emailed a confirmation.
        </p>
        <Field label="How did they pay?" htmlFor="p-method">
          <select id="p-method" value={method} onChange={(e) => setMethod(e.target.value)}>
            {order.paymentMethods.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </Field>
        <Field label="Reference (optional)" htmlFor="p-ref" hint="Transaction ID, UTR number or receipt number.">
          <input id="p-ref" value={reference} onChange={(e) => setReference(e.target.value)} maxLength={120} />
        </Field>
        <Field label="Note (optional)" htmlFor="p-note">
          <textarea id="p-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
        </Field>
        <FormError>{error}</FormError>
        <div className="a-dialog-actions">
          <button type="button" className="a-btn a-btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="a-btn a-btn-primary" disabled={busy === 'pay'}>
            {busy === 'pay' ? 'Saving…' : `Confirm ${money(order.price.total)} received`}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
