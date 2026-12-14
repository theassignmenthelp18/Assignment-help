// Design for the "Essay Writing Help" menu section: an editorial layout with a centred hero,
// an essay outline, essay types, a model paragraph and a quality checklist.
import { FaCheck } from 'react-icons/fa';
import { Link } from '../../lib/navigation.jsx';
import { Breadcrumbs } from '../../components/ui.jsx';
import { SectionHeading } from '../../components/common.jsx';
import Faq from '../../components/Faq.jsx';
import { PageState, RelatedLinks } from './shared.jsx';

export default function EssayPage({ entry, region, data, loading, error, reload, basics }) {
  const copy = data?.copy || {};
  return (
    <>
      <section className="ess-hero">
        <div className="container ess-hero-inner">
          <Breadcrumbs items={basics.crumbs} />
          <p className="ess-kicker">Essay writing help</p>
          <h1>{entry.title}</h1>
          {data?.lead && <p className="ess-lead">{data.lead}</p>}
          <div className="ess-cta">
            <Link to={basics.orderLink} className="btn btn-accent btn-lg">
              Get a model essay
            </Link>
            <a href="#ess-anatomy" className="btn btn-ghost btn-lg">
              How we build it
            </a>
          </div>
        </div>
      </section>

      <PageState loading={loading} error={error} reload={reload} />
      {data && (
        <>
          <section className="section ess-intro">
            <div className="container ess-narrow">
              {data.intro.map((p) => (
                <p key={p.slice(0, 40)}>{p}</p>
              ))}
            </div>
          </section>

          {copy.outline && (
            <section className="section ess-anatomy" id="ess-anatomy">
              <div className="container ess-anatomy-grid">
                <div className="ess-anatomy-copy">
                  <h2>The shape of a strong essay</h2>
                </div>
                <ol className="ess-doc">
                  {copy.outline.map((o) => (
                    <li key={o.part}>
                      <span className="ess-doc-label">{o.part}</span>
                      <p>{o.text}</p>
                    </li>
                  ))}
                </ol>
              </div>
            </section>
          )}

          {copy.types && (
            <section className="section ess-types">
              <div className="container">
                <SectionHeading title="Essays we help with" />
                <div className="ess-types-grid">
                  {copy.types.map((t) => (
                    <article key={t.title} className="ess-type">
                      <h3>{t.title}</h3>
                      <p>{t.text}</p>
                    </article>
                  ))}
                </div>
              </div>
            </section>
          )}

          {copy.example && (
            <section className="ess-example">
              <div className="container ess-narrow">
                <figure>
                  <figcaption>{copy.example.label}</figcaption>
                  <blockquote>{copy.example.text}</blockquote>
                </figure>
              </div>
            </section>
          )}

          {copy.checks && (
            <section className="section ess-checks">
              <div className="container ess-checks-inner">
                <div>
                  <h2>Checked before it reaches you</h2>
                  <RelatedLinks data={data} region={region} title="More essay help" className="ess-related" />
                </div>
                <ul>
                  {copy.checks.map((c) => (
                    <li key={c}>
                      <FaCheck aria-hidden="true" /> {c}
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          )}
        </>
      )}

      {data && <Faq items={data.faqs} title={`Questions about ${entry.title}`} subtitle="" />}
      <section className="ess-band">
        <div className="container ess-band-inner">
          <p>Have an essay question ready?</p>
          <Link to={basics.orderLink} className="btn btn-accent btn-lg">
            Order now
          </Link>
        </div>
      </section>
    </>
  );
}
