// Building blocks shared by the staff panel pages.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaArrowLeft, FaCheckCircle, FaExclamationTriangle, FaInfoCircle, FaTimes, FaSearch, FaChevronLeft, FaChevronRight, FaInbox } from 'react-icons/fa';
import { errorMessage } from '../api/errors.js';
import { formatINR, formatDate, formatDateTime } from '../lib/format.js';

export const STATUS_LABELS = {
  pending_payment: 'Awaiting payment',
  in_progress: 'In progress',
  quality_check: 'Quality check',
  delivered: 'Delivered',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export const money = (n) => formatINR(n);
export const date = (iso) => (iso ? formatDate(iso) : '—');
export const dateTime = (iso) => (iso ? formatDateTime(iso) : '—');

/** "3 h ago", "in 2 days" — relative time for deadlines and activity. */
export function relative(iso) {
  if (!iso) return '';
  const diff = new Date(iso).getTime() - Date.now();
  const abs = Math.abs(diff);
  const units = [
    [86400e3, 'day'],
    [3600e3, 'hour'],
    [60e3, 'minute'],
  ];
  const [size, unit] = units.find(([s]) => abs >= s) || [60e3, 'minute'];
  const n = Math.max(1, Math.round(abs / size));
  const label = `${n} ${unit}${n === 1 ? '' : 's'}`;
  return diff >= 0 ? `in ${label}` : `${label} ago`;
}

export function PageHeader({ title, subtitle, actions, back }) {
  return (
    <header className="a-page-head">
      <div>
        {back && (
          <Link to={back.to} className="a-back">
            <FaArrowLeft aria-hidden="true" /> {back.label}
          </Link>
        )}
        <h1>{title}</h1>
        {subtitle && <p className="a-sub">{subtitle}</p>}
      </div>
      {actions && <div className="a-head-actions">{actions}</div>}
    </header>
  );
}

export function Card({ title, actions, children, className = '', id }) {
  return (
    <section className={`a-card ${className}`} id={id} aria-label={typeof title === 'string' ? title : undefined}>
      {(title || actions) && (
        <div className="a-card-head">
          {title && <h2>{title}</h2>}
          {actions && <div className="a-card-actions">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function StatTile({ label, value, hint, to, tone }) {
  const body = (
    <>
      <span className="a-stat-label">{label}</span>
      <strong className="a-stat-value">{value}</strong>
      {hint && <span className={`a-stat-hint ${tone ? `tone-${tone}` : ''}`}>{hint}</span>}
    </>
  );
  return to ? (
    <Link to={to} className={`a-stat ${tone ? `is-${tone}` : ''}`}>
      {body}
    </Link>
  ) : (
    <div className={`a-stat ${tone ? `is-${tone}` : ''}`}>{body}</div>
  );
}

export function StatusBadge({ status }) {
  return <span className={`a-badge status-${status}`}>{STATUS_LABELS[status] || status}</span>;
}

export function Badge({ tone = 'neutral', children, title }) {
  return (
    <span className={`a-badge tone-${tone}`} title={title}>
      {children}
    </span>
  );
}

export function Loading({ label = 'Loading…' }) {
  return (
    <div className="a-loading" role="status">
      <span className="a-spinner" aria-hidden="true" />
      {label}
    </div>
  );
}

export function ErrorBox({ error, onRetry }) {
  return (
    <div className="a-error" role="alert">
      <FaExclamationTriangle aria-hidden="true" />
      <div>
        <strong>{error?.status === 404 ? 'Not found' : 'Something went wrong'}</strong>
        <p>{errorMessage(error)}</p>
      </div>
      {onRetry && error?.status !== 404 && (
        <button type="button" className="a-btn" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function Empty({ title = 'Nothing here yet', text, action }) {
  return (
    <div className="a-empty">
      <FaInbox aria-hidden="true" />
      <strong>{title}</strong>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}

export function Pagination({ page, pages, onChange }) {
  if (!pages || pages <= 1) return null;
  return (
    <nav className="a-pagination" aria-label="Pages">
      <button type="button" className="a-btn a-btn-icon" onClick={() => onChange(page - 1)} disabled={page <= 1} aria-label="Previous page">
        <FaChevronLeft aria-hidden="true" />
      </button>
      <span>
        Page {page} of {pages}
      </span>
      <button type="button" className="a-btn a-btn-icon" onClick={() => onChange(page + 1)} disabled={page >= pages} aria-label="Next page">
        <FaChevronRight aria-hidden="true" />
      </button>
    </nav>
  );
}

/** A row of filter buttons: options = [[value, label, count?]]. */
export function Chips({ options, value, onChange, label }) {
  return (
    <div className="a-chips" role="group" aria-label={label}>
      {options.map(([v, text, count]) => (
        <button key={v || 'all'} type="button" className={value === v ? 'is-active' : ''} aria-pressed={value === v} onClick={() => onChange(v)}>
          {text}
          {count !== undefined && <span className="a-chip-count">{count}</span>}
        </button>
      ))}
    </div>
  );
}

export function SearchBox({ value, onSubmit, placeholder }) {
  const [text, setText] = useState(value || '');
  useEffect(() => setText(value || ''), [value]);
  return (
    <form
      className="a-search"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(text.trim());
      }}
    >
      <FaSearch aria-hidden="true" />
      <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
      {value && (
        <button
          type="button"
          className="a-search-clear"
          aria-label="Clear search"
          onClick={() => {
            setText('');
            onSubmit('');
          }}
        >
          <FaTimes aria-hidden="true" />
        </button>
      )}
    </form>
  );
}

export function Field({ label, htmlFor, hint, children, wide }) {
  return (
    <div className={`a-field ${wide ? 'is-wide' : ''}`}>
      {label && <label htmlFor={htmlFor}>{label}</label>}
      {children}
      {hint && <small>{hint}</small>}
    </div>
  );
}

/** Modal dialog on the browser's native <dialog> (focus handling and Esc built in). */
export function Dialog({ open, title, onClose, children, wide }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
      // Start in the first field of a form (the browser would pick the close button).
      el.querySelector('.a-dialog-body :is(input:not([type="hidden"]), select, textarea)')?.focus();
    }
    if (!open && el.open) el.close();
  }, [open]);
  return (
    <dialog ref={ref} className={`a-dialog ${wide ? 'is-wide' : ''}`} onClose={onClose} onCancel={onClose} aria-label={title}>
      {open && (
        <>
          <div className="a-dialog-head">
            <h2>{title}</h2>
            <button type="button" className="a-btn a-btn-icon a-btn-ghost" onClick={onClose} aria-label="Close">
              <FaTimes aria-hidden="true" />
            </button>
          </div>
          <div className="a-dialog-body">{children}</div>
        </>
      )}
    </dialog>
  );
}

/** Destructive actions ask once more, inline: "Delete" -> "Delete? Yes / Cancel". */
export function ConfirmButton({ children, question = 'Are you sure?', confirmLabel = 'Yes', onConfirm, className = 'a-btn', disabled, title }) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!asking) {
    return (
      <button type="button" className={className} onClick={() => setAsking(true)} disabled={disabled} title={title}>
        {children}
      </button>
    );
  }
  return (
    <span className="a-confirm" role="group" aria-label={question}>
      <span>{question}</span>
      <button
        type="button"
        className="a-btn a-btn-danger"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            await onConfirm();
          } finally {
            setBusy(false);
            setAsking(false);
          }
        }}
      >
        {busy ? '…' : confirmLabel}
      </button>
      <button type="button" className="a-btn a-btn-ghost" onClick={() => setAsking(false)}>
        Cancel
      </button>
    </span>
  );
}

/* ---------------------------------------------------------------- toasts */

const ToastContext = createContext(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const toast = useCallback((message, tone = 'success') => {
    const id = Math.random().toString(36).slice(2);
    setItems((list) => [...list.slice(-3), { id, message, tone }]);
    setTimeout(() => setItems((list) => list.filter((t) => t.id !== id)), tone === 'error' ? 7000 : 4000);
  }, []);
  const icons = { success: FaCheckCircle, error: FaExclamationTriangle, info: FaInfoCircle };
  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="a-toasts" aria-live="polite">
        {items.map(({ id, message, tone }) => {
          const Icon = icons[tone] || FaInfoCircle;
          return (
            <div key={id} className={`a-toast tone-${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
              <Icon aria-hidden="true" />
              <span>{message}</span>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

/**
 * Runs an action with a busy flag and a toast for the result.
 * inline: errors are returned as the third value instead of a toast (for dialogs,
 * where a toast would sit behind the modal backdrop).
 */
export function useAction({ inline = false } = {}) {
  const toast = useToast();
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const run = useCallback(
    async (name, fn, success) => {
      setBusy(name);
      setError('');
      try {
        const result = await fn();
        if (success) toast(typeof success === 'function' ? success(result) : success, 'success');
        return result;
      } catch (err) {
        if (inline) setError(errorMessage(err));
        else toast(errorMessage(err), 'error');
        return undefined;
      } finally {
        setBusy('');
      }
    },
    [toast, inline]
  );
  return [busy, run, error];
}

export function FormError({ children }) {
  return children ? (
    <p className="a-form-error is-wide" role="alert">
      {children}
    </p>
  ) : null;
}

/** Starts a CSV download (the browser sends the login cookie). */
export function ExportButton({ kind, children = 'Export CSV' }) {
  return (
    <a className="a-btn" href={`/api/admin/export/${kind}.csv`} download>
      {children}
    </a>
  );
}
