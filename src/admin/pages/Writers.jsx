import { useMemo, useState } from 'react';
import { FaPlus, FaPen, FaTrash, FaExternalLinkAlt, FaStar } from 'react-icons/fa';
import useApi from '../../hooks/useApi.js';
import { adminApi } from '../api.js';
import { slugify } from '../../lib/format.js';
import { PageHeader, Card, Loading, ErrorBox, Empty, Dialog, Field, Chips, ConfirmButton, FormError, useAction } from '../ui.jsx';

const FILTERS = [
  ['', 'All'],
  ['visible', 'Visible'],
  ['hidden', 'Hidden'],
];

const EMPTY = {
  name: '',
  slug: '',
  subject: '',
  subjects: '',
  degree: '',
  university: '',
  bio: '',
  rating: 4.8,
  orders: 0,
  experience: 1,
  successRate: 98,
  responseTime: '15 minutes',
  joined: new Date().getFullYear(),
  active: true,
  sort: 0,
};

export default function Writers() {
  const { data, error, reload, setData } = useApi((opts) => adminApi.writers(opts), []);
  const [filter, setFilter] = useState('');
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState(null);
  const [busy, run] = useAction();

  const items = useMemo(() => {
    const list = data?.items || [];
    const needle = q.trim().toLowerCase();
    return list.filter(
      (w) =>
        (filter !== 'visible' || w.active) &&
        (filter !== 'hidden' || !w.active) &&
        (!needle || `${w.name} ${w.subject} ${w.subjects.join(' ')}`.toLowerCase().includes(needle))
    );
  }, [data, filter, q]);

  if (error && !data) return <ErrorBox error={error} onRetry={reload} />;
  if (!data) return <Loading />;

  const replace = (w) =>
    setData((d) => {
      const assignedOrders = d.items.find((x) => x.id === w.id)?.assignedOrders || 0;
      const row = { ...w, assignedOrders };
      return { ...d, items: d.items.some((x) => x.id === w.id) ? d.items.map((x) => (x.id === w.id ? row : x)) : [...d.items, row] };
    });
  const patch = async (w, changes, message) => {
    const next = await run(`patch-${w.id}`, () => adminApi.updateWriter(w.id, changes), message);
    if (next) replace(next);
  };
  const counts = { visible: data.items.filter((w) => w.active).length, hidden: data.items.filter((w) => !w.active).length };

  return (
    <>
      <PageHeader
        title="Writers"
        subtitle="Profiles shown on the website’s Writers page. You also assign these writers to orders."
        actions={
          <button type="button" className="a-btn a-btn-primary" onClick={() => setEditing('new')}>
            <FaPlus aria-hidden="true" /> Add writer
          </button>
        }
      />
      <div className="a-toolbar">
        <Chips
          label="Show"
          options={FILTERS.map(([v, label]) => [v, label, v ? counts[v] : data.items.length])}
          value={filter}
          onChange={setFilter}
        />
        <div className="a-toolbar-row">
          <div className="a-search">
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or subject" aria-label="Search writers" />
          </div>
        </div>
      </div>
      <Card>
        {!items.length ? (
          <Empty title="No writers match" text={data.items.length ? 'Try another filter or search.' : 'Add your first writer profile.'} />
        ) : (
          <div className="a-table-wrap">
            <table className="a-table">
              <thead>
                <tr>
                  <th scope="col">Writer</th>
                  <th scope="col">Qualification</th>
                  <th scope="col" className="num">
                    Rating
                  </th>
                  <th scope="col" className="num">
                    Orders here
                  </th>
                  <th scope="col">On the website</th>
                  <th scope="col">
                    <span className="a-visually-hidden">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((w) => (
                  <tr key={w.id} className={w.active ? '' : 'is-muted'}>
                    <td data-label="Writer" className="a-name-cell">
                      <strong>{w.name}</strong>
                      <small className="a-cell-sub">{w.subject}</small>
                    </td>
                    <td data-label="Qualification">
                      {w.degree || <span className="a-muted">—</span>}
                      {w.university && <small className="a-cell-sub">{w.university}</small>}
                    </td>
                    <td data-label="Rating" className="num">
                      <FaStar aria-hidden="true" className="a-star-inline" /> {Number(w.rating).toFixed(1)}
                      <small className="a-cell-sub">{w.orders.toLocaleString('en-IN')} orders on profile</small>
                    </td>
                    <td data-label="Orders here" className="num">
                      {w.assignedOrders}
                    </td>
                    <td data-label="On the website">
                      <div className="a-toggles">
                        <label>
                          <input
                            type="checkbox"
                            checked={w.active}
                            disabled={busy === `patch-${w.id}`}
                            onChange={() => patch(w, { active: !w.active }, w.active ? `${w.name} is hidden` : `${w.name} is visible`)}
                          />
                          <span>Visible on the site</span>
                        </label>
                      </div>
                    </td>
                    <td className="a-actions-cell">
                      {w.active && (
                        <a className="a-btn a-btn-icon a-btn-ghost" href={`/writers/${w.slug}`} target="_blank" rel="noopener" title="View on the website" aria-label={`View ${w.name} on the website`}>
                          <FaExternalLinkAlt aria-hidden="true" />
                        </a>
                      )}
                      <button type="button" className="a-btn a-btn-icon" onClick={() => setEditing(w)} aria-label={`Edit ${w.name}`} title="Edit">
                        <FaPen aria-hidden="true" />
                      </button>
                      <ConfirmButton
                        className="a-btn a-btn-icon a-btn-ghost"
                        disabled={w.assignedOrders > 0}
                        title={w.assignedOrders > 0 ? 'Assigned to orders: hide the profile instead' : `Delete ${w.name}`}
                        question={`Delete ${w.name}?`}
                        confirmLabel="Delete"
                        onConfirm={async () => {
                          const r = await run(`delete-${w.id}`, () => adminApi.deleteWriter(w.id), `${w.name} deleted`);
                          if (r) setData((d) => ({ ...d, items: d.items.filter((x) => x.id !== w.id) }));
                        }}
                      >
                        <FaTrash aria-label={`Delete ${w.name}`} />
                      </ConfirmButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {editing && (
        <WriterDialog
          writer={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(w) => {
            replace(w);
            setEditing(null);
          }}
        />
      )}
    </>
  );
}

function WriterDialog({ writer, onClose, onSaved }) {
  const { data: subjects } = useApi((opts) => adminApi.subjects(opts), []);
  const [form, setForm] = useState(() => (writer ? { ...writer, subjects: writer.subjects.filter((s) => s !== writer.subject).join(', ') } : { ...EMPTY }));
  const [slugTouched, setSlugTouched] = useState(Boolean(writer));
  const [busy, run, error] = useAction({ inline: true });

  const set = (key) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [key]: value, ...(key === 'name' && !slugTouched ? { slug: slugify(value) } : {}) }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const body = {
      name: form.name.trim(),
      slug: slugify(form.slug || form.name),
      subject: form.subject.trim(),
      subjects: String(form.subjects)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      degree: form.degree.trim(),
      university: form.university.trim(),
      bio: form.bio.trim(),
      rating: Number(form.rating),
      orders: Number(form.orders) || 0,
      experience: Number(form.experience) || 0,
      successRate: Number(form.successRate) || 0,
      responseTime: String(form.responseTime || '').trim(),
      joined: Number(form.joined) || null,
      active: form.active,
      sort: Number(form.sort) || 0,
    };
    const saved = await run('save', () => (writer ? adminApi.updateWriter(writer.id, body) : adminApi.createWriter(body)), writer ? 'Profile saved' : `${body.name} added`);
    if (saved) onSaved(saved);
  };

  return (
    <Dialog open title={writer ? `Edit ${writer.name}` : 'Add a writer'} onClose={onClose} wide>
      <form onSubmit={submit} className="a-form a-form-grid">
        <Field label="Name" htmlFor="w-name">
          <input id="w-name" value={form.name} onChange={set('name')} required maxLength={80} />
        </Field>
        <Field label="Profile address" htmlFor="w-slug" hint={`/writers/${slugify(form.slug || form.name) || '…'}`}>
          <input
            id="w-slug"
            value={form.slug}
            onChange={(e) => {
              setSlugTouched(true);
              set('slug')(e);
            }}
            maxLength={80}
          />
        </Field>
        <Field label="Main subject" htmlFor="w-subject">
          <input id="w-subject" list="w-subject-list" value={form.subject} onChange={set('subject')} required maxLength={80} />
          <datalist id="w-subject-list">
            {(subjects || []).map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </Field>
        <Field label="Other subjects" htmlFor="w-subjects" hint="Separate with commas.">
          <input id="w-subjects" value={form.subjects} onChange={set('subjects')} placeholder="e.g. Finance, Economics" />
        </Field>
        <Field label="Degree" htmlFor="w-degree">
          <input id="w-degree" value={form.degree} onChange={set('degree')} maxLength={120} placeholder="e.g. PhD in Accounting" />
        </Field>
        <Field label="University" htmlFor="w-uni">
          <input id="w-uni" value={form.university} onChange={set('university')} maxLength={120} />
        </Field>
        <Field label="About" htmlFor="w-bio" wide>
          <textarea id="w-bio" rows={4} value={form.bio} onChange={set('bio')} maxLength={1500} />
        </Field>
        <Field label="Rating (1–5)" htmlFor="w-rating">
          <input id="w-rating" type="number" min="1" max="5" step="0.1" value={form.rating} onChange={set('rating')} required />
        </Field>
        <Field label="Orders completed" htmlFor="w-orders" hint="Shown on the profile.">
          <input id="w-orders" type="number" min="0" step="1" value={form.orders} onChange={set('orders')} />
        </Field>
        <Field label="Years of experience" htmlFor="w-exp">
          <input id="w-exp" type="number" min="0" max="80" step="1" value={form.experience} onChange={set('experience')} />
        </Field>
        <Field label="Success rate (%)" htmlFor="w-success">
          <input id="w-success" type="number" min="0" max="100" step="1" value={form.successRate} onChange={set('successRate')} />
        </Field>
        <Field label="Usual response time" htmlFor="w-response">
          <input id="w-response" value={form.responseTime} onChange={set('responseTime')} maxLength={60} placeholder="e.g. 15 minutes" />
        </Field>
        <Field label="Joined (year)" htmlFor="w-joined">
          <input id="w-joined" type="number" min="2000" max="2100" step="1" value={form.joined ?? ''} onChange={set('joined')} />
        </Field>
        <Field label="Order in lists" htmlFor="w-sort" hint="Lower numbers come first.">
          <input id="w-sort" type="number" step="1" value={form.sort} onChange={set('sort')} />
        </Field>
        <div className="a-field is-wide a-checks">
          <label>
            <input type="checkbox" checked={form.active} onChange={set('active')} /> Visible on the website
          </label>
        </div>
        <FormError>{error}</FormError>
        <div className="a-dialog-actions is-wide">
          <button type="button" className="a-btn a-btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="a-btn a-btn-primary" disabled={busy === 'save'}>
            {busy === 'save' ? 'Saving…' : writer ? 'Save profile' : 'Add writer'}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
