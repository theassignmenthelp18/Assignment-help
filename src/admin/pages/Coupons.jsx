import { useState } from 'react';
import { FaPlus, FaPen, FaTrash } from 'react-icons/fa';
import useApi from '../../hooks/useApi.js';
import { adminApi } from '../api.js';
import { PageHeader, Card, Badge, Loading, ErrorBox, Empty, Dialog, Field, ConfirmButton, FormError, useAction, date } from '../ui.jsx';

const pad = (n) => String(n).padStart(2, '0');
const toDateInput = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

function couponState(c) {
  if (!c.active) return ['neutral', 'Switched off'];
  if (c.expiresAt && new Date(c.expiresAt) <= new Date()) return ['warning', 'Expired'];
  if (c.maxUses !== null && c.usedCount >= c.maxUses) return ['warning', 'Used up'];
  return ['good', 'Active'];
}

const EMPTY = { code: '', title: '', percent: 10, description: '', terms: '', audience: 'any', maxUses: '', expiresAt: '', active: true, showOnSite: true, sort: 0 };

export default function Coupons() {
  const { data, error, reload, setData } = useApi((opts) => adminApi.coupons(opts), []);
  const [editing, setEditing] = useState(null); // null | 'new' | coupon
  const [busy, run] = useAction();

  if (error && !data) return <ErrorBox error={error} onRetry={reload} />;
  if (!data) return <Loading />;

  const replace = (coupon) => setData((d) => ({ ...d, items: d.items.some((c) => c.id === coupon.id) ? d.items.map((c) => (c.id === coupon.id ? coupon : c)) : [...d.items, coupon] }));
  const toggle = async (c) => {
    const next = await run(`toggle-${c.id}`, () => adminApi.updateCoupon(c.id, { active: !c.active }), c.active ? `${c.code} switched off` : `${c.code} switched on`);
    if (next) replace(next);
  };

  return (
    <>
      <PageHeader
        title="Coupons"
        subtitle="Discount codes customers can use when they order. Codes marked “Show on the website” are listed on the Offers page."
        actions={
          <button type="button" className="a-btn a-btn-primary" onClick={() => setEditing('new')}>
            <FaPlus aria-hidden="true" /> New coupon
          </button>
        }
      />
      <Card>
        {!data.items.length ? (
          <Empty title="No coupons" text="Create a code to give customers a discount." />
        ) : (
          <div className="a-table-wrap">
            <table className="a-table">
              <thead>
                <tr>
                  <th scope="col">Code</th>
                  <th scope="col" className="num">
                    Discount
                  </th>
                  <th scope="col">Who can use it</th>
                  <th scope="col" className="num">
                    Used
                  </th>
                  <th scope="col">Expires</th>
                  <th scope="col">Status</th>
                  <th scope="col">
                    <span className="a-visually-hidden">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((c) => {
                  const [tone, label] = couponState(c);
                  return (
                    <tr key={c.id}>
                      <td data-label="Code">
                        <strong className="a-mono">{c.code}</strong>
                        <small className="a-cell-sub">{c.title}</small>
                      </td>
                      <td data-label="Discount" className="num">
                        {c.percent}%
                      </td>
                      <td data-label="Who can use it">{data.audiences[c.audience] || c.audience}</td>
                      <td data-label="Used" className="num">
                        {c.usedCount}
                        {c.maxUses !== null ? ` / ${c.maxUses}` : ''}
                      </td>
                      <td data-label="Expires">{c.expiresAt ? date(c.expiresAt) : <span className="a-muted">Never</span>}</td>
                      <td data-label="Status">
                        <Badge tone={tone}>{label}</Badge>
                        {c.showOnSite && c.active && <small className="a-cell-sub">on the Offers page</small>}
                      </td>
                      <td className="a-actions-cell">
                        <button type="button" className="a-btn" onClick={() => toggle(c)} disabled={busy === `toggle-${c.id}`}>
                          {c.active ? 'Switch off' : 'Switch on'}
                        </button>
                        <button type="button" className="a-btn a-btn-icon" onClick={() => setEditing(c)} aria-label={`Edit ${c.code}`} title="Edit">
                          <FaPen aria-hidden="true" />
                        </button>
                        <ConfirmButton
                          className="a-btn a-btn-icon a-btn-ghost"
                          title={`Delete ${c.code}`}
                          question={`Delete ${c.code}?`}
                          confirmLabel="Delete"
                          onConfirm={async () => {
                            const r = await run(`delete-${c.id}`, () => adminApi.deleteCoupon(c.id), `${c.code} deleted`);
                            if (r) setData((d) => ({ ...d, items: d.items.filter((x) => x.id !== c.id) }));
                          }}
                        >
                          <FaTrash aria-label={`Delete ${c.code}`} />
                        </ConfirmButton>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {editing && (
        <CouponDialog
          coupon={editing === 'new' ? null : editing}
          audiences={data.audiences}
          onClose={() => setEditing(null)}
          onSaved={(c) => {
            replace(c);
            setEditing(null);
          }}
        />
      )}
    </>
  );
}

function CouponDialog({ coupon, audiences, onClose, onSaved }) {
  const [form, setForm] = useState(() =>
    coupon ? { ...coupon, maxUses: coupon.maxUses ?? '', expiresAt: toDateInput(coupon.expiresAt) } : { ...EMPTY }
  );
  const [busy, run, error] = useAction({ inline: true });
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const body = {
      code: form.code.trim().toUpperCase(),
      title: form.title.trim(),
      percent: Number(form.percent),
      description: form.description.trim(),
      terms: form.terms.trim(),
      audience: form.audience,
      maxUses: form.maxUses === '' ? null : Number(form.maxUses),
      // The code works until the end of the chosen day (local time).
      expiresAt: form.expiresAt ? new Date(`${form.expiresAt}T23:59:59`).toISOString() : null,
      active: form.active,
      showOnSite: form.showOnSite,
      sort: Number(form.sort) || 0,
    };
    const saved = await run('save', () => (coupon ? adminApi.updateCoupon(coupon.id, body) : adminApi.createCoupon(body)), coupon ? 'Coupon saved' : `Coupon ${body.code} created`);
    if (saved) onSaved(saved);
  };

  return (
    <Dialog open title={coupon ? `Edit ${coupon.code}` : 'New coupon'} onClose={onClose} wide>
      <form onSubmit={submit} className="a-form a-form-grid">
        <Field label="Code" htmlFor="cp-code" hint="Letters, numbers, - and _. Customers type this.">
          <input id="cp-code" className="a-mono" value={form.code} onChange={set('code')} required pattern="[A-Za-z0-9_\-]{3,30}" maxLength={30} />
        </Field>
        <Field label="Discount (%)" htmlFor="cp-percent">
          <input id="cp-percent" type="number" min="1" max="90" step="1" value={form.percent} onChange={set('percent')} required />
        </Field>
        <Field label="Title" htmlFor="cp-title" wide hint="Shown on the Offers page and at checkout.">
          <input id="cp-title" value={form.title} onChange={set('title')} required maxLength={120} placeholder="e.g. 25% off your first order" />
        </Field>
        <Field label="Description" htmlFor="cp-desc" wide>
          <textarea id="cp-desc" rows={2} value={form.description} onChange={set('description')} maxLength={300} />
        </Field>
        <Field label="Terms" htmlFor="cp-terms" wide>
          <textarea id="cp-terms" rows={2} value={form.terms} onChange={set('terms')} maxLength={300} placeholder="e.g. Valid on orders of 2 pages or more." />
        </Field>
        <Field label="Who can use it" htmlFor="cp-audience">
          <select id="cp-audience" value={form.audience} onChange={set('audience')}>
            {Object.entries(audiences).map(([v, label]) => (
              <option key={v} value={v}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Usage limit" htmlFor="cp-max" hint="Total uses. Leave empty for no limit.">
          <input id="cp-max" type="number" min="1" step="1" value={form.maxUses} onChange={set('maxUses')} />
        </Field>
        <Field label="Last day" htmlFor="cp-exp" hint="Leave empty if it never expires.">
          <input id="cp-exp" type="date" value={form.expiresAt} onChange={set('expiresAt')} />
        </Field>
        <Field label="Order on the Offers page" htmlFor="cp-sort" hint="Lower numbers come first.">
          <input id="cp-sort" type="number" step="1" value={form.sort} onChange={set('sort')} />
        </Field>
        <div className="a-field is-wide a-checks">
          <label>
            <input type="checkbox" checked={form.active} onChange={set('active')} /> Active (customers can use it)
          </label>
          <label>
            <input type="checkbox" checked={form.showOnSite} onChange={set('showOnSite')} /> Show on the website’s Offers page
          </label>
        </div>
        <FormError>{error}</FormError>
        <div className="a-dialog-actions is-wide">
          <button type="button" className="a-btn a-btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="a-btn a-btn-primary" disabled={busy === 'save'}>
            {busy === 'save' ? 'Saving…' : coupon ? 'Save coupon' : 'Create coupon'}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
