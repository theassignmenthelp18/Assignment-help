import { useState } from 'react';
import { Link } from '../lib/navigation.jsx';
import {
  FaChevronRight,
  FaChevronLeft,
  FaExclamationTriangle,
  FaInbox,
  FaRegCopy,
  FaCheck,
  FaStar,
  FaRegStar,
} from 'react-icons/fa';
import api from '../api/index.js';
import { errorMessage } from '../api/errors.js';
import useApi from '../hooks/useApi.js';

export function Breadcrumbs({ items = [] }) {
  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      <ol>
        {items.map((item, i) => (
          <li key={`${item.label}-${i}`}>
            {item.to && i < items.length - 1 ? <Link to={item.to}>{item.label}</Link> : <span aria-current="page">{item.label}</span>}
            {i < items.length - 1 && <FaChevronRight aria-hidden="true" />}
          </li>
        ))}
      </ol>
    </nav>
  );
}

// Light tinted header band used at the top of inner pages.
export function PageHeader({ title, subtitle, crumbs, eyebrow, children }) {
  return (
    <section className="page-header">
      <div className="container page-header-inner">
        {crumbs && <Breadcrumbs items={crumbs} />}
        {eyebrow && <span className="page-eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
        {children}
      </div>
    </section>
  );
}

export function Loader({ label = 'Loading…', block = false }) {
  return (
    <div className={`loader${block ? ' block' : ''}`} role="status">
      <span className="spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function ErrorState({ error, onRetry, title = 'Could not load this' }) {
  const notFound = error?.status === 404;
  // data-not-found: the server sends this page with status 404 (a missing writer, sample, post…).
  return (
    <div className="state-box" role="alert" data-not-found={notFound ? '' : undefined}>
      <FaExclamationTriangle className="state-icon error" aria-hidden="true" />
      <h2>{notFound ? 'Not found' : title}</h2>
      <p>{notFound ? 'The item you are looking for does not exist or has been moved.' : errorMessage(error)}</p>
      <div className="state-actions">
        {onRetry && !notFound && (
          <button type="button" className="btn btn-primary btn-sm" onClick={onRetry}>
            Try again
          </button>
        )}
        <Link to="/" className="btn btn-outline btn-sm">
          Go to homepage
        </Link>
      </div>
    </div>
  );
}

export function EmptyState({ title = 'Nothing here yet', text, action }) {
  return (
    <div className="state-box">
      <FaInbox className="state-icon" aria-hidden="true" />
      <h2>{title}</h2>
      {text && <p>{text}</p>}
      {action && <div className="state-actions">{action}</div>}
    </div>
  );
}

export function Alert({ tone = 'info', children }) {
  return (
    <div className={`alert alert-${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      {children}
    </div>
  );
}

export function Pagination({ page, pages, onChange }) {
  if (!pages || pages <= 1) return null;
  const start = Math.max(1, Math.min(page - 2, pages - 4));
  const numbers = Array.from({ length: Math.min(5, pages) }, (_, i) => start + i);
  return (
    <nav className="pagination" aria-label="Pagination">
      <button type="button" onClick={() => onChange(page - 1)} disabled={page <= 1} aria-label="Previous page">
        <FaChevronLeft />
      </button>
      {numbers.map((n) => (
        <button key={n} type="button" className={n === page ? 'active' : ''} onClick={() => onChange(n)} aria-current={n === page ? 'page' : undefined}>
          {n}
        </button>
      ))}
      <button type="button" onClick={() => onChange(page + 1)} disabled={page >= pages} aria-label="Next page">
        <FaChevronRight />
      </button>
    </nav>
  );
}

export const STATUS_LABELS = {
  pending_payment: 'Awaiting payment',
  in_progress: 'In progress',
  quality_check: 'Quality check',
  delivered: 'Delivered',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export function StatusBadge({ status }) {
  return <span className={`status-badge status-${status}`}>{STATUS_LABELS[status] || status}</span>;
}

export function CopyButton({ text, label = 'Copy', className = 'btn btn-outline btn-sm' }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the text stays visible to copy by hand */
    }
  };
  return (
    <button type="button" className={className} onClick={copy}>
      {copied ? <FaCheck aria-hidden="true" /> : <FaRegCopy aria-hidden="true" />} {copied ? 'Copied' : label}
    </button>
  );
}

export function Field({ label, htmlFor, hint, error, children }) {
  return (
    <div className="field-block">
      {label && <label htmlFor={htmlFor}>{label}</label>}
      {children}
      {hint && !error && <small className="field-hint">{hint}</small>}
      {error && <small className="field-error">{error}</small>}
    </div>
  );
}

const FALLBACK_COUNTRIES = [
  { iso: 'GB', name: 'United Kingdom', dial: '+44' },
  { iso: 'US', name: 'United States', dial: '+1' },
  { iso: 'IN', name: 'India', dial: '+91' },
];

// Country dial-code picker, loaded from GET /api/countries (one request per visit).
export function CountryCodeSelect({ value, onChange, name = 'countryCode', id, className = '' }) {
  const { data } = useApi(() => api.meta.countries(), []);
  const list = Array.isArray(data) && data.length ? data : FALLBACK_COUNTRIES;
  const groups = new Map();
  list.forEach((c) => groups.set(c.dial, [...(groups.get(c.dial) || []), c.name]));
  return (
    <select id={id} name={name} value={value} onChange={(e) => onChange?.(e.target.value)} aria-label="Country code" className={className}>
      {[...groups].map(([dial, names]) => (
        <option key={dial} value={dial}>
          {dial} {names.join(' / ')}
        </option>
      ))}
    </select>
  );
}

export function StarInput({ value, onChange, name = 'rating' }) {
  return (
    <div className="star-input" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
          className={n <= value ? 'on' : ''}
          onClick={() => onChange(n)}
          name={name}
        >
          {n <= value ? <FaStar /> : <FaRegStar />}
        </button>
      ))}
    </div>
  );
}
