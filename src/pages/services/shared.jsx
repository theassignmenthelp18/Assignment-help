// Pieces shared by the service page designs (one design per Services menu section).
import { FaArrowRight } from 'react-icons/fa';
import { Link } from '../../lib/navigation.jsx';
import { KIND_INFO, SERVICE_FOR_KIND } from '../../data/routes.js';
import { Loader, ErrorState } from '../../components/ui.jsx';

/** Breadcrumbs, the order link (pre-filled service and subject) and the section label for a page. */
export function serviceBasics(entry, region) {
  const info = KIND_INFO[entry.kind] || KIND_INFO.service;
  const service = SERVICE_FOR_KIND[entry.kind] || 'Assignment Help';
  const subject = entry.topic && !['city', 'country'].includes(entry.kind) ? entry.topic : '';
  const orderLink = `/order?service=${encodeURIComponent(service)}${subject ? `&subject=${encodeURIComponent(subject)}` : ''}`;
  const crumbs = [
    { label: 'Home', to: '/' },
    ...(region === 'us' ? [{ label: 'USA', to: '/us' }] : []),
    ...(info.hub !== `/${entry.slug}` ? [{ label: info.label, to: info.hub }] : []),
    { label: entry.title },
  ];
  return { info, service, subject, orderLink, crumbs };
}

/** Loading and error states for the part of the page that comes from the API. */
export function PageState({ loading, error, reload }) {
  if (loading) {
    return (
      <div className="container svc-state">
        <Loader block label="Loading page content…" />
      </div>
    );
  }
  if (error) {
    return (
      <div className="container svc-state">
        <ErrorState error={error} onRetry={reload} />
      </div>
    );
  }
  return null;
}

/** Links to other pages in the same section. */
export function RelatedLinks({ data, region, title = 'Related services', className = '' }) {
  if (!data?.related?.length) return null;
  return (
    <nav className={`svc-related ${className}`} aria-label={title}>
      <h2>{title}</h2>
      <ul>
        {data.related.map((r) => (
          <li key={r.path}>
            <Link to={r.path}>{r.title}</Link>
          </li>
        ))}
      </ul>
      <Link to={region === 'us' ? '/us' : data.hub} className="read-more">
        View all <FaArrowRight aria-hidden="true" />
      </Link>
    </nav>
  );
}
