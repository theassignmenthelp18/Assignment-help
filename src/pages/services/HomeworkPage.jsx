// Design for the "Do My Homework" menu section: a hero with a worked example, topics,
// study tips and a closing call to action.
import { Link } from '../../lib/navigation.jsx';
import { Breadcrumbs } from '../../components/ui.jsx';
import { SectionHeading } from '../../components/common.jsx';
import Faq from '../../components/Faq.jsx';
import { PageState, RelatedLinks } from './shared.jsx';

export default function HomeworkPage({ entry, region, data, loading, error, reload, basics }) {
  const copy = data?.copy || {};
  const example = copy.example;
  return (
    <>
      <section className="hw-hero">
        <div className={`container hw-hero-inner${example ? '' : ' single'}`}>
          <div>
            <Breadcrumbs items={basics.crumbs} />
            <h1>{entry.title}</h1>
            {data?.lead && <p className="hw-lead">{data.lead}</p>}
            <div className="svc-cta">
              <Link to={basics.orderLink} className="btn btn-accent btn-lg">
                Send your question
              </Link>
              <a href="#hw-topics" className="btn btn-outline btn-lg">
                What we cover
              </a>
            </div>
          </div>
          {example && (
            <figure className="hw-example">
              <figcaption>
                <span className="hw-tag">Worked example</span>
                <span className="hw-subject">{example.subject}</span>
              </figcaption>
              <p className="hw-q">
                <strong>Question.</strong> {example.question}
              </p>
              <ol className="hw-steps">
                {example.steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
              <p className="hw-answer">
                <strong>Answer.</strong> {example.answer}
              </p>
            </figure>
          )}
        </div>
      </section>

      <PageState loading={loading} error={error} reload={reload} />
      {data && (
        <>
          <section className="section hw-intro" id="hw-topics">
            <div className="container hw-intro-grid">
              <div className="prose">
                {data.intro.map((p) => (
                  <p key={p.slice(0, 40)}>{p}</p>
                ))}
              </div>
              <div className="hw-side">
                {copy.topics && (
                  <div className="hw-topics">
                    <h2>{copy.topicsTitle}</h2>
                    <ul>
                      {copy.topics.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <RelatedLinks data={data} region={region} title="More homework help" className="hw-related" />
              </div>
            </div>
          </section>

          {copy.tips && (
            <section className="section hw-tips">
              <div className="container">
                <SectionHeading title="Tips from our tutors" />
                <ol className="hw-tips-grid">
                  {copy.tips.map((t, i) => (
                    <li key={t.title}>
                      <span className="hw-tip-num" aria-hidden="true">
                        {i + 1}
                      </span>
                      <h3>{t.title}</h3>
                      <p>{t.text}</p>
                    </li>
                  ))}
                </ol>
              </div>
            </section>
          )}
        </>
      )}

      {data && <Faq items={data.faqs} title={`${entry.title}: quick answers`} subtitle="" />}
      <section className="hw-band">
        <div className="container hw-band-inner">
          <strong>Stuck on a question?</strong>
          <Link to={basics.orderLink} className="btn btn-accent btn-lg">
            Get help now
          </Link>
        </div>
      </section>
    </>
  );
}
