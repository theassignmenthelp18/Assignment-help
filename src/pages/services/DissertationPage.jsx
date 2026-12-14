// Design for the "Dissertation Help" menu section: a hero with a chapter roadmap, key facts,
// topic ideas (topic pages) and support at every stage.
import { Link } from '../../lib/navigation.jsx';
import { Breadcrumbs } from '../../components/ui.jsx';
import { SectionHeading } from '../../components/common.jsx';
import Faq from '../../components/Faq.jsx';
import { PageState, RelatedLinks } from './shared.jsx';

export default function DissertationPage({ entry, region, data, loading, error, reload, basics }) {
  const copy = data?.copy || {};
  const topicGroups = copy.topicGroups || (data?.topics?.length ? [{ subject: 'Topic ideas', items: data.topics }] : null);
  return (
    <>
      <section className="dis-hero">
        <div className={`container dis-hero-inner${copy.roadmap ? '' : ' single'}`}>
          <div className="dis-hero-copy">
            <Breadcrumbs items={basics.crumbs} />
            <h1>{entry.title}</h1>
            {data?.lead && <p className="dis-lead">{data.lead}</p>}
            <div className="svc-cta">
              <Link to={basics.orderLink} className="btn btn-accent btn-lg">
                Order Now
              </Link>
              <a href={topicGroups ? '#dis-topics' : '#dis-stages'} className="btn btn-outline btn-lg">
                {topicGroups ? 'See topic ideas' : 'Support by stage'}
              </a>
            </div>
          </div>
          {copy.roadmap && (
            <aside className="dis-roadmap" aria-labelledby="dis-roadmap-title">
              <h2 id="dis-roadmap-title">{copy.roadmapTitle}</h2>
              <ol>
                {copy.roadmap.map((c, i) => (
                  <li key={c.title}>
                    <span className="dis-step" aria-hidden="true">
                      {i + 1}
                    </span>
                    <div>
                      <strong>{c.title}</strong>
                      <p>{c.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </aside>
          )}
        </div>
      </section>

      <PageState loading={loading} error={error} reload={reload} />
      {data && (
        <>
          <section className="section dis-intro">
            <div className={`container dis-intro-grid${copy.facts ? '' : ' single'}`}>
              <div className="prose">
                {data.intro.map((p) => (
                  <p key={p.slice(0, 40)}>{p}</p>
                ))}
              </div>
              {copy.facts && (
                <dl className="dis-facts">
                  {copy.facts.map((f) => (
                    <div key={f.label}>
                      <dt>{f.label}</dt>
                      <dd>{f.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </section>

          {topicGroups && (
            <section className="section dis-topics" id="dis-topics">
              <div className="container">
                <SectionHeading title="Dissertation topic ideas" />
                <div className="dis-topic-grid">
                  {topicGroups.map((g) => (
                    <article key={g.subject} className="dis-topic-card">
                      <h3>{g.subject}</h3>
                      <ul>
                        {g.items.map((t) => (
                          <li key={t}>{t}</li>
                        ))}
                      </ul>
                    </article>
                  ))}
                </div>
              </div>
            </section>
          )}

          {copy.stages && (
            <section className="section dis-stages" id="dis-stages">
              <div className="container">
                <SectionHeading title="Support at every stage" />
                <div className="dis-stage-list">
                  {copy.stages.map((s) => (
                    <div key={s.stage} className="dis-stage">
                      <h3>{s.stage}</h3>
                      <p>{s.help}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          <div className="container dis-related-wrap">
            <RelatedLinks data={data} region={region} title="More dissertation help" className="dis-related" />
          </div>
        </>
      )}

      {data && <Faq items={data.faqs} title={`${entry.title}: common questions`} subtitle="" />}
    </>
  );
}
