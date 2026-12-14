// Design for the "Assignment Services" menu section: split hero with the price calculator,
// numbered deliverables, a process rail and audience cards.
import { FaCheckCircle } from 'react-icons/fa';
import { Link } from '../../lib/navigation.jsx';
import { Breadcrumbs } from '../../components/ui.jsx';
import { SectionHeading } from '../../components/common.jsx';
import PriceCalculator from '../../components/PriceCalculator.jsx';
import Faq from '../../components/Faq.jsx';
import { PageState, RelatedLinks } from './shared.jsx';

export default function AssignmentPage({ entry, region, data, loading, error, reload, basics, openOffer }) {
  const copy = data?.copy || {};
  return (
    <>
      <section className="svc-hero asg-hero">
        <div className="container svc-hero-inner">
          <div className="svc-hero-copy">
            <Breadcrumbs items={basics.crumbs} />
            <h1>{entry.title}</h1>
            {data?.lead && <p className="svc-lead">{data.lead}</p>}
            {copy.points && (
              <ul className="svc-points">
                {copy.points.map((p) => (
                  <li key={p}>
                    <FaCheckCircle aria-hidden="true" /> {p}
                  </li>
                ))}
              </ul>
            )}
            <div className="svc-cta">
              <Link to={basics.orderLink} className="btn btn-accent btn-lg">
                Order Now
              </Link>
              <a href="#asg-what" className="btn btn-outline btn-lg">
                What you get
              </a>
            </div>
          </div>
          <PriceCalculator onMoreDiscounts={openOffer} defaultService={basics.service} defaultSubject={basics.subject} variant="request" />
        </div>
      </section>

      <PageState loading={loading} error={error} reload={reload} />
      {data && (
        <>
          <section className="section asg-intro">
            <div className="container asg-intro-grid">
              <div className="prose">
                <h2>Is this the right service for you?</h2>
                {data.intro.map((p) => (
                  <p key={p.slice(0, 40)}>{p}</p>
                ))}
              </div>
              <RelatedLinks data={data} region={region} title="Other assignment services" className="asg-related" />
            </div>
          </section>

          {copy.deliverables && (
            <section className="section asg-deliver" id="asg-what">
              <div className="container">
                <SectionHeading title="What you get" />
                <ol className="asg-deliver-grid">
                  {copy.deliverables.map((d, i) => (
                    <li key={d.title}>
                      <span className="asg-num" aria-hidden="true">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <h3>{d.title}</h3>
                      <p>{d.text}</p>
                    </li>
                  ))}
                </ol>
              </div>
            </section>
          )}

          {copy.process && (
            <section className="asg-process" aria-labelledby="asg-process-title">
              <div className="container">
                <h2 id="asg-process-title" className="asg-process-title">
                  How it works
                </h2>
                <ol className="asg-rail">
                  {copy.process.map((s, i) => (
                    <li key={s.title}>
                      <span className="asg-rail-dot" aria-hidden="true">
                        {i + 1}
                      </span>
                      <strong>{s.title}</strong>
                      <p>{s.text}</p>
                    </li>
                  ))}
                </ol>
              </div>
            </section>
          )}

          {copy.audience && (
            <section className="section asg-audience">
              <div className="container">
                <SectionHeading title="Who it helps" />
                <div className="asg-audience-grid">
                  {copy.audience.map((a) => (
                    <article key={a.title} className="asg-audience-card">
                      <h3>{a.title}</h3>
                      <p>{a.text}</p>
                    </article>
                  ))}
                </div>
              </div>
            </section>
          )}
        </>
      )}

      {data && <Faq items={data.faqs} title={`${entry.title}: your questions`} subtitle="" />}
    </>
  );
}
