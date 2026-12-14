import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FaCheck, FaUndo, FaTrash, FaEnvelope, FaPhone, FaWhatsapp } from 'react-icons/fa';
import useApi from '../../hooks/useApi.js';
import { adminApi } from '../api.js';
import { PageHeader, Card, Badge, Loading, ErrorBox, Empty, Pagination, Chips, SearchBox, ExportButton, ConfirmButton, useAction, dateTime, relative } from '../ui.jsx';

export const LEAD_TYPES = {
  contact: 'Contact form',
  callback: 'Callback request',
  call: 'Call request',
  whatsapp: 'WhatsApp',
  offer: 'Offer claim',
  hire: 'Hire a writer',
};
const STATUSES = [
  ['new', 'New'],
  ['handled', 'Handled'],
  ['', 'All'],
];
const DETAIL_LABELS = { whatsappOptIn: 'WhatsApp updates', writer: 'Writer', service: 'Service' };
const digits = (phone) => phone.replace(/[^\d+]/g, '');

export default function Inbox() {
  const [params, setParams] = useSearchParams();
  const query = {
    status: params.has('status') ? params.get('status') : 'new',
    type: params.get('type') || '',
    q: params.get('q') || '',
    page: Number(params.get('page')) || 1,
  };
  const set = (changes) => {
    const next = { ...query, page: 1, ...changes };
    const clean = Object.fromEntries(Object.entries(next).filter(([k, v]) => v && !(k === 'page' && v === 1) && !(k === 'status' && v === 'new')));
    if (next.status === '') clean.status = '';
    setParams(clean);
  };
  const { data, error, loading, reload, setData } = useApi((opts) => adminApi.inbox(query, opts), [params.toString()], { keepPrevious: true });

  const updateItem = (id, changes) => setData((d) => ({ ...d, items: d.items.map((l) => (l.id === id ? { ...l, ...changes } : l)) }));
  const removeItem = (id) => setData((d) => ({ ...d, items: d.items.filter((l) => l.id !== id), total: d.total - 1 }));

  return (
    <>
      <PageHeader title="Inbox" subtitle="Callback and call requests, WhatsApp chats, contact forms and offer claims." actions={<ExportButton kind="leads" />} />
      <div className="a-toolbar">
        <Chips label="Status" options={STATUSES} value={query.status} onChange={(status) => set({ status })} />
        <div className="a-toolbar-row">
          <SearchBox value={query.q} onSubmit={(q) => set({ q })} placeholder="Name, email, phone or message" />
          <label className="a-select-inline">
            <span>Type</span>
            <select value={query.type} onChange={(e) => set({ type: e.target.value })}>
              <option value="">All types</option>
              {Object.entries(LEAD_TYPES).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className={loading && data ? 'is-refreshing' : ''}>
        {error && !data ? (
          <ErrorBox error={error} onRetry={reload} />
        ) : !data ? (
          <Loading />
        ) : !data.items.length ? (
          <Card>
            <Empty
              title={query.status === 'new' && !query.q && !query.type ? 'All caught up' : 'Nothing here'}
              text={query.status === 'new' && !query.q && !query.type ? 'There are no new requests.' : 'No requests match these filters.'}
            />
          </Card>
        ) : (
          <ul className="a-leads">
            {data.items.map((lead) => (
              <Lead key={lead.id} lead={lead} onUpdate={updateItem} onRemove={removeItem} />
            ))}
          </ul>
        )}
        {data && <Pagination page={data.page} pages={data.pages} onChange={(page) => set({ page })} />}
      </div>
    </>
  );
}

function Lead({ lead, onUpdate, onRemove }) {
  const [notes, setNotes] = useState(lead.notes || '');
  const [busy, run] = useAction();
  useEffect(() => setNotes(lead.notes || ''), [lead.notes]);
  const details = Object.entries(lead.details || {}).filter(([, v]) => v !== '' && v !== null && v !== undefined);

  const setStatus = async (status) => {
    const r = await run('status', () => adminApi.updateLead(lead.id, { status }), status === 'handled' ? 'Marked as handled' : 'Moved back to new');
    if (r) onUpdate(lead.id, r);
  };
  const saveNotes = async () => {
    const r = await run('notes', () => adminApi.updateLead(lead.id, { notes }), 'Notes saved');
    if (r) onUpdate(lead.id, r);
  };

  return (
    <li className={`a-card a-lead ${lead.status === 'handled' ? 'is-handled' : ''}`}>
      <div className="a-lead-head">
        <div>
          <span className="a-title-row">
            <Badge tone={lead.status === 'new' ? 'warning' : 'neutral'}>{LEAD_TYPES[lead.type] || lead.type}</Badge>
            {lead.status === 'handled' && <Badge tone="good">Handled</Badge>}
          </span>
          <h2>{lead.name || lead.email || lead.phone || 'Visitor'}</h2>
        </div>
        <time dateTime={lead.at} title={dateTime(lead.at)}>
          {relative(lead.at)}
        </time>
      </div>

      <ul className="a-lead-contact">
        {lead.email && (
          <li>
            <a href={`mailto:${lead.email}`}>
              <FaEnvelope aria-hidden="true" /> {lead.email}
            </a>
          </li>
        )}
        {lead.phone && (
          <>
            <li>
              <a href={`tel:${digits(lead.phone)}`}>
                <FaPhone aria-hidden="true" /> {lead.phone}
              </a>
            </li>
            <li>
              <a href={`https://wa.me/${digits(lead.phone).replace('+', '')}`} target="_blank" rel="noopener noreferrer">
                <FaWhatsapp aria-hidden="true" /> WhatsApp
              </a>
            </li>
          </>
        )}
      </ul>

      {lead.subject && <p className="a-lead-subject">{lead.subject}</p>}
      {lead.message && <p className="a-pre a-lead-message">{lead.message}</p>}
      {details.length > 0 && (
        <dl className="a-dl a-dl-inline">
          {details.map(([k, v]) => (
            <div key={k}>
              <dt>{DETAIL_LABELS[k] || k}</dt>
              <dd>{typeof v === 'boolean' ? (v ? 'Yes' : 'No') : String(v)}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="a-lead-notes">
        <label htmlFor={`lead-notes-${lead.id}`}>Staff notes</label>
        <textarea
          id={`lead-notes-${lead.id}`}
          rows={2}
          value={notes}
          maxLength={2000}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="e.g. Called back, sending a quote by email"
        />
      </div>

      <div className="a-lead-actions">
        {notes !== (lead.notes || '') && (
          <button type="button" className="a-btn" onClick={saveNotes} disabled={busy === 'notes'}>
            {busy === 'notes' ? 'Saving…' : 'Save notes'}
          </button>
        )}
        {lead.status === 'new' ? (
          <button type="button" className="a-btn a-btn-primary" onClick={() => setStatus('handled')} disabled={busy === 'status'}>
            <FaCheck aria-hidden="true" /> Mark handled
          </button>
        ) : (
          <button type="button" className="a-btn" onClick={() => setStatus('new')} disabled={busy === 'status'}>
            <FaUndo aria-hidden="true" /> Move back to new
          </button>
        )}
        <ConfirmButton
          className="a-btn a-btn-ghost"
          question="Delete this request?"
          confirmLabel="Delete"
          onConfirm={async () => {
            const r = await run('delete', () => adminApi.deleteLead(lead.id), 'Request deleted');
            if (r) onRemove(lead.id);
          }}
        >
          <FaTrash aria-hidden="true" /> Delete
        </ConfirmButton>
      </div>
    </li>
  );
}
