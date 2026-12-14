// Design for the "Case Study" menu section: a hero with a company snapshot, the questions a
// case study answers, and the frameworks applied to the company.
import { Link } from '../../lib/navigation.jsx';
import { Breadcrumbs } from '../../components/ui.jsx';
import { SectionHeading } from '../../components/common.jsx';
import Faq from '../../components/Faq.jsx';
import { PageState, RelatedLinks } from './shared.jsx';

export default function CaseStudyPage({ entry, region, data, loading, error, reload, basics }) {
  const copy = data?.copy || {};
  return (
    <>
      <section className="cs-hero">
        <div className={`container cs-hero-inner${copy.snapshot ? '' : ' single'}`}>
          <div>
            <Breadcrumbs items={basics.crumbs} />
            <h1>{entry.title}</h1>
            {data?.lead && <p className="cs-lead">{data.lead}</p>}
            <div className="svc-cta">
              <Link to={basics.orderLink} className="btn btn-accent btn-lg">
                Order Now
              </Link>
              <a href="#cs-frameworks" className="btn btn-outline btn-lg">
                Frameworks we use
              </a>
            </div>
          </div>
          {copy.snapshot && (
            <aside className="cs-snapshot" aria-labelledby="cs-snapshot-title">
              <h2 id="cs-snapshot-title">{copy.snapshotTitle}</h2>
              <dl>
                {copy.snapshot.map((s) => (
                  <div key={s.label}>
                    <dt>{s.label}</dt>
                    <dd>{s.value}</dd>
                  </div>
                ))}
              </dl>
            </aside>
          )}
        </div>
      </section>

      <PageState loading={loading} error={error} reload={reload} />
      {data && (
        <>
          <section className="section cs-intro">
            <div className="container cs-intro-grid">
              <div className="prose">
                {data.intro.map((p) => (
                  <p key={p.slice(0, 40)}>{p}</p>
                ))}
              </div>
              {copy.questions && (
                <div className="cs-questions">
                  <h2>{copy.questionsTitle}</h2>
                  <ol>
                    {copy.questions.map((q) => (
                      <li key={q}>{q}</li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          </section>

          {copy.frameworks && (
            <section className="section cs-frameworks" id="cs-frameworks">
              <div className="container">
                <SectionHeading title={entry.topic ? `Frameworks applied to ${entry.topic}` : 'Frameworks we apply'} />
                <div className="cs-fw-grid">
                  {copy.frameworks.map((f) => (
                    <article key={f.name} className="cs-fw">
                      <span className="cs-fw-name">{f.name}</span>
                      <p>{f.text}</p>
                    </article>
                  ))}
                </div>
              </div>
            </section>
          )}

          <div className="container cs-related-wrap">
            <RelatedLinks data={data} region={region} title="Other case studies" className="cs-related" />
          </div>
        </>
      )}

      {data && <Faq items={data.faqs} title={`${entry.title}: what students ask`} subtitle="" />}
    </>
  );
}
