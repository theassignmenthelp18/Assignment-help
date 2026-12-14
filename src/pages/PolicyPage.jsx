import { useParams } from 'react-router-dom';
import { Link } from '../lib/navigation.jsx';
import usePageTitle from '../hooks/usePageTitle.js';
import { POLICIES } from '../data/pagesContent.js';
import { PageHeader } from '../components/ui.jsx';
import NotFoundPage from './NotFoundPage.jsx';

const POLICY_LINKS = [
  ['Refund Policy', '/refund-policy'],
  ['Cancellation Policy', '/cancellation-policy'],
  ['Terms & Conditions', '/terms-conditions'],
  ['Privacy Policy', '/privacy-policy'],
  ['Fair Usage Policy', '/fair-usage-policy'],
];

export default function PolicyPage({ slug: slugProp }) {
  const params = useParams();
  const slug = slugProp || params.slug;
  const policy = POLICIES[slug];
  usePageTitle(policy?.title || 'Policy');
  if (!policy) return <NotFoundPage />;

  return (
    <>
      <PageHeader title={policy.title} subtitle="Last updated: 1 November 2026" crumbs={[{ label: 'Home', to: '/' }, { label: policy.title }]} />
      <section className="section">
        <div className="container content-with-aside">
          <article className="prose">
            {policy.sections.map((s) => (
              <section key={s.h}>
                <h2>{s.h}</h2>
                {s.p?.map((p) => (
                  <p key={p.slice(0, 30)}>{p}</p>
                ))}
                {s.list && (
                  <ul>
                    {s.list.map((li) => (
                      <li key={li}>{li}</li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
            <p>
              Questions? <Link to="/contact-us">Contact us</Link> and we will be happy to help.
            </p>
          </article>
          <aside className="aside-card">
            <h3>Policies</h3>
            <ul className="link-list">
              {POLICY_LINKS.map(([label, to]) => (
                <li key={to}>
                  <Link to={to} aria-current={to === `/${slug}` ? 'page' : undefined}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </section>
    </>
  );
}
