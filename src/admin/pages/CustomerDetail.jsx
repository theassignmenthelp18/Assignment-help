import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FaWallet, FaKey, FaBan, FaUndo } from 'react-icons/fa';
import useApi from '../../hooks/useApi.js';
import { adminApi } from '../api.js';
import { useStaff } from '../auth.jsx';
import { AccountBadges } from './Customers.jsx';
import { PageHeader, Card, StatusBadge, Badge, Loading, ErrorBox, Dialog, Field, ConfirmButton, FormError, useAction, money, date, dateTime, relative } from '../ui.jsx';

export default function CustomerDetail() {
  const { customerId } = useParams();
  const { user: me } = useStaff();
  // keepPrevious: after a change the page refreshes in place instead of flashing a spinner.
  const { data: c, error, reload, setData } = useApi((opts) => adminApi.customer(customerId, opts), [customerId], { keepPrevious: true });
  const [walletOpen, setWalletOpen] = useState(false);
  const [busy, run] = useAction();

  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!c || String(c.id) !== String(customerId)) return <Loading />;

  // Changes return the account row; reload to refresh the lists (wallet history, activity).
  const refresh = (row) => {
    if (row) setData((old) => ({ ...old, ...row }));
    reload();
  };
  const self = me.id === c.id;

  return (
    <>
      <PageHeader
        back={{ to: '/customers', label: 'Customers' }}
        title={
          <span className="a-title-row">
            {c.name} <AccountBadges user={c} />
          </span>
        }
        subtitle={`Joined ${date(c.createdAt)} · ${c.lastLoginAt ? `last login ${relative(c.lastLoginAt)}` : 'never logged in'}`}
        actions={
          <>
            <button type="button" className="a-btn" onClick={() => setWalletOpen(true)}>
              <FaWallet aria-hidden="true" /> Adjust wallet
            </button>
            {c.canReset && (
              <ConfirmButton
                question={`Email a reset link to ${c.email}?`}
                confirmLabel="Send"
                onConfirm={() => run('reset', () => adminApi.sendPasswordReset(c.id), (r) => r.message).then(() => reload())}
              >
                <FaKey aria-hidden="true" /> Send password reset
              </ConfirmButton>
            )}
            {!self && !c.owner && (c.disabled ? (
              <button
                type="button"
                className="a-btn"
                disabled={busy === 'enable'}
                onClick={() => run('enable', () => adminApi.updateCustomer(c.id, { disabled: false }), 'Account re-enabled').then(refresh)}
              >
                <FaUndo aria-hidden="true" /> Re-enable account
              </button>
            ) : (
              <ConfirmButton
                className="a-btn a-btn-danger-ghost"
                question="Disable this account? They are logged out and cannot log in."
                confirmLabel="Disable"
                onConfirm={() => run('disable', () => adminApi.updateCustomer(c.id, { disabled: true }), 'Account disabled').then(refresh)}
              >
                <FaBan aria-hidden="true" /> Disable account
              </ConfirmButton>
            ))}
          </>
        }
      />

      {c.disabled && (
        <p className="a-banner tone-critical" role="status">
          This account is disabled. The customer cannot log in or place orders until you re-enable it.
        </p>
      )}

      <div className="a-detail">
        <div className="a-detail-main">
          <Card title={`Orders (${c.orderList.length})`} actions={c.orderList.length > 0 && <Link to={`/orders?customer=${c.id}`}>Open in Orders</Link>}>
            {c.orderList.length ? (
              <div className="a-table-wrap">
                <table className="a-table">
                  <thead>
                    <tr>
                      <th scope="col">Order</th>
                      <th scope="col">Status</th>
                      <th scope="col" className="num">
                        Total
                      </th>
                      <th scope="col">Placed</th>
                    </tr>
                  </thead>
                  <tbody>
                    {c.orderList.map((o) => (
                      <tr key={o.id}>
                        <td data-label="Order">
                          <Link to={`/orders/${o.id}`} className="a-strong-link">
                            {o.id}
                          </Link>
                          <small className="a-cell-sub">{o.service}</small>
                        </td>
                        <td data-label="Status">
                          <StatusBadge status={o.status} />
                          {o.overdue && <Badge tone="critical">Overdue</Badge>}
                        </td>
                        <td data-label="Total" className="num">
                          {money(o.total)}
                        </td>
                        <td data-label="Placed">{date(o.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="a-muted">No orders yet.</p>
            )}
          </Card>

          <Card title="Wallet history">
            {c.transactions.length ? (
              <ul className="a-ledger">
                {c.transactions.map((t) => (
                  <li key={t.id}>
                    <span>
                      {t.note}
                      <small>{dateTime(t.at)}</small>
                    </span>
                    <strong className={t.type === 'credit' ? 'tone-good' : ''}>
                      {t.type === 'credit' ? '+' : '−'} {money(t.amount)}
                    </strong>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="a-muted">No wallet activity.</p>
            )}
          </Card>

          <Card title="Staff actions on this account">
            {c.activity.length ? (
              <ul className="a-activity">
                {c.activity.map((a) => (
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
          </Card>
        </div>

        <aside className="a-detail-side">
          <Profile c={c} onSaved={refresh} />
          <Card title="Wallet">
            <p className="a-big-number">{money(c.wallet)}</p>
            <p className="a-hint">Customers can use their wallet balance when they pay for an order.</p>
            <button type="button" className="a-btn a-btn-block" onClick={() => setWalletOpen(true)}>
              <FaWallet aria-hidden="true" /> Add or remove credit
            </button>
          </Card>
          <Card title="Totals">
            <dl className="a-dl a-dl-tight">
              <div>
                <dt>Orders</dt>
                <dd>{c.orders}</dd>
              </div>
              <div>
                <dt>Paid in total</dt>
                <dd>{money(c.spent)}</dd>
              </div>
            </dl>
          </Card>
        </aside>
      </div>

      <WalletDialog customer={c} open={walletOpen} onClose={() => setWalletOpen(false)} onDone={refresh} />
    </>
  );
}

function Profile({ c, onSaved }) {
  const [name, setName] = useState(c.name);
  const [busy, run] = useAction();
  useEffect(() => setName(c.name), [c.name]);
  const save = async (e) => {
    e.preventDefault();
    const row = await run('name', () => adminApi.updateCustomer(c.id, { name: name.trim() }), 'Name updated');
    if (row) onSaved(row);
  };
  return (
    <Card title="Profile">
      <form onSubmit={save} className="a-form">
        <Field label="Name" htmlFor="c-name">
          <div className="a-input-row">
            <input id="c-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} />
            <button type="submit" className="a-btn" disabled={busy === 'name' || !name.trim() || name.trim() === c.name}>
              Save
            </button>
          </div>
        </Field>
      </form>
      <dl className="a-dl a-dl-stack">
        <div>
          <dt>Email</dt>
          <dd>{c.email ? <a href={`mailto:${c.email}`}>{c.email}</a> : '—'}</dd>
        </div>
        <div>
          <dt>Phone</dt>
          <dd>
            {c.phone ? (
              <>
                <a href={`tel:${c.countryCode}${c.phoneNumber}`}>{c.phone}</a> {c.phoneVerified ? <Badge tone="good">Verified</Badge> : <Badge>Not verified</Badge>}
              </>
            ) : (
              '—'
            )}
          </dd>
        </div>
        <div>
          <dt>Account type</dt>
          <dd>{c.owner ? 'Owner (set in ADMIN_EMAILS)' : c.role === 'admin' ? 'Staff' : 'Customer'}</dd>
        </div>
        <div>
          <dt>Customer ID</dt>
          <dd>{c.id}</dd>
        </div>
      </dl>
    </Card>
  );
}

function WalletDialog({ customer, open, onClose, onDone }) {
  const [type, setType] = useState('credit');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [busy, run, error] = useAction({ inline: true });
  const value = Number(amount);
  const valid = value > 0 && note.trim() && (type === 'credit' || value <= customer.wallet);
  const verb = type === 'credit' ? 'Add' : 'Remove';
  const submitLabel = busy === 'wallet' ? 'Saving…' : `${verb} ${value > 0 ? money(value) : 'credit'}`;

  const submit = async (e) => {
    e.preventDefault();
    const row = await run('wallet', () => adminApi.adjustWallet(customer.id, { type, amount: value, note: note.trim() }), `Wallet ${type === 'credit' ? 'credited' : 'debited'}`);
    if (row) {
      onDone(row);
      onClose();
      setAmount('');
      setNote('');
    }
  };

  return (
    <Dialog open={open} title={`Wallet: ${customer.name}`} onClose={onClose}>
      <form onSubmit={submit} className="a-form">
        <p>
          Current balance: <strong>{money(customer.wallet)}</strong>
        </p>
        <div className="a-segmented" role="radiogroup" aria-label="Type of change">
          {[
            ['credit', 'Add credit'],
            ['debit', 'Remove credit'],
          ].map(([v, label]) => (
            <label key={v} className={type === v ? 'is-active' : ''}>
              <input type="radio" name="w-type" value={v} checked={type === v} onChange={() => setType(v)} />
              {label}
            </label>
          ))}
        </div>
        <Field label="Amount (INR)" htmlFor="w-amount" hint={type === 'debit' ? `At most ${money(customer.wallet)}.` : 'Up to INR 100,000.'}>
          <input id="w-amount" type="number" inputMode="decimal" min="0.01" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required />
        </Field>
        <Field label="Reason" htmlFor="w-note" hint="The customer sees this in their wallet history.">
          <input id="w-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="e.g. Refund for order IAH-10245" required />
        </Field>
        <FormError>{error}</FormError>
        <div className="a-dialog-actions">
          <button type="button" className="a-btn a-btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="a-btn a-btn-primary" disabled={!valid || busy === 'wallet'}>
            {submitLabel}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
