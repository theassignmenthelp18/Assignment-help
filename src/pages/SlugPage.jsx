import { useParams } from 'react-router-dom';
import { findServicePage } from '../data/routes.js';
import ServicePage from './ServicePage.jsx';
import HubPage from './HubPage.jsx';
import PolicyPage from './PolicyPage.jsx';
import NotFoundPage from './NotFoundPage.jsx';

// Serves every /<slug> and /us/<slug> URL from the original sitemap.
export default function SlugPage({ region }) {
  const { slug } = useParams();
  const entry = findServicePage(slug, region);
  if (!entry) return <NotFoundPage />;
  if (entry.kind === 'hub') return <HubPage entry={entry} />;
  if (entry.kind === 'policy') return <PolicyPage slug={entry.slug} />;
  return <ServicePage key={`${region || 'uk'}-${slug}`} entry={entry} region={region} />;
}
