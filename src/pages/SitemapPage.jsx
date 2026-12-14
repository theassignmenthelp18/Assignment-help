import { Link } from '../lib/navigation.jsx';
import usePageTitle from '../hooks/usePageTitle.js';
import { STATIC_ROUTES, SERVICE_PAGES, US_PAGES, KIND_INFO, EXTRA_POLICIES } from '../data/routes.js';
import { PageHeader } from '../components/ui.jsx';

const KIND_ORDER = ['service', 'subject', 'essay', 'dissertation', 'dissertation-topics', 'coursework', 'homework', 'thesis', 'case-study', 'city', 'country', 'hub', 'policy'];

function LinkGroup({ title, links }) {
  return (
    <div className="sitemap-group">
      <h2>
        {title} <span>({links.length})</span>
      </h2>
      <ul>
        {links.map(([label, to]) => (
          <li key={to}>
            <Link to={to}>{label}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Every route on the site. Content pages (blog, samples, answers, writers) are listed on their index pages.
export default function SitemapPage() {
  usePageTitle('Sitemap');
  const staticGroups = STATIC_ROUTES.reduce((acc, r) => {
    (acc[r.group] = acc[r.group] || []).push([r.title, r.path]);
    return acc;
  }, {});
  const byKind = KIND_ORDER.map((kind) => [
    KIND_INFO[kind].label,
    [
      ...SERVICE_PAGES.filter((p) => p.kind === kind).map((p) => [p.title, `/${p.slug}`]),
      ...(kind === 'policy' ? EXTRA_POLICIES.map((p) => [p.title, p.path]) : []),
    ],
  ]);
  const total = STATIC_ROUTES.length + SERVICE_PAGES.length + US_PAGES.length + EXTRA_POLICIES.length;

  return (
    <>
      <PageHeader title="Sitemap" subtitle={`${total} pages, plus every blog post, sample, answer and writer profile.`} crumbs={[{ label: 'Home', to: '/' }, { label: 'Sitemap' }]} />
      <section className="section">
        <div className="container sitemap">
          {Object.entries(staticGroups).map(([group, links]) => (
            <LinkGroup key={group} title={group} links={links} />
          ))}
          {byKind.map(([title, links]) => (
            <LinkGroup key={title} title={title} links={links} />
          ))}
          <LinkGroup title="US Services" links={US_PAGES.map((p) => [p.title, `/us/${p.slug}`])} />
        </div>
      </section>
    </>
  );
}
