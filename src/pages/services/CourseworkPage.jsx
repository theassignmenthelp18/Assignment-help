// Design for the "Coursework Help" menu section: a hero with a marking-criteria card,
// a criterion-by-criterion table, topic chips and what you receive.
import { FaCheck } from 'react-icons/fa';
import { Link } from '../../lib/navigation.jsx';
import { Breadcrumbs } from '../../components/ui.jsx';
import { SectionHeading } from '../../components/common.jsx';
import Faq from '../../components/Faq.jsx';
import { PageState, RelatedLinks } from './shared.jsx';

export default function CourseworkPage({ entry, region, data, loading, error, reload, basics }) {
  const copy = data?.copy || {};
  return (
    <>
      <section className="cw-hero">
        <div className={`container cw-hero-inner${copy.rubric ? '' : ' single'}`}>
          <div>
            <Breadcrumbs items={basics.crumbs} />
            <h1>{entry.title}</h1>
            {data?.lead && <p className="cw-lead">{data.lead}</p>}
            <div className="svc-cta">
              <Link to={basics.orderLink} className="btn btn-accent btn-lg">
                Order Now
              </Link>
              <a href="#cw-rubric" className="btn btn-outline btn-lg">
                How marks are earned
              </a>
            </div>
          </div>
          {copy.rubric && (
            <aside className="cw-card" aria-label="Marking criteria we write to">
              <div className="cw-card-head">
                <span>Marking criteria</span>
                <span>Covered</span>
              </div>
              <ul>
                {copy.rubric.map((r) => (
                  <li key={r.criterion}>
                    <span>{r.criterion}</span>
                    <FaCheck aria-label="covered" />
                  </li>
                ))}
              </ul>
            </aside>
          )}
        </div>
      </section>

      <PageState loading={loading} error={error} reload={reload} />
      {data && (
        <>
          <section className="section cw-intro">
            <div className="container cw-intro-grid">
              {data.intro.map((p) => (
                <p key={p.slice(0, 40)}>{p}</p>
              ))}
            </div>
          </section>

          {copy.rubric && (
            <section className="section cw-rubric" id="cw-rubric">
              <div className="container">
                <SectionHeading title="How each criterion is met" />
                <table className="cw-table">
                  <thead>
                    <tr>
                      <th scope="col">Criterion</th>
                      <th scope="col">What the writer does</th>
                    </tr>
                  </thead>
                  <tbody>
                    {copy.rubric.map((r) => (
                      <tr key={r.criterion}>
                        <td>{r.criterion}</td>
                        <td>{r.how}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {copy.modules && (
            <section className="cw-modules">
              <div className="container">
                <h2>{copy.modulesTitle}</h2>
                <ul className="cw-chips">
                  {copy.modules.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              </div>
            </section>
          )}

          <section className="section cw-deliver">
            <div className="container cw-deliver-inner">
              {copy.deliverables && (
                <div>
                  <h2>What you receive</h2>
                  <ul>
                    {copy.deliverables.map((d) => (
                      <li key={d}>
                        <FaCheck aria-hidden="true" /> {d}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <RelatedLinks data={data} region={region} title="More coursework help" className="cw-related" />
            </div>
          </section>
        </>
      )}

      {data && <Faq items={data.faqs} title={`${entry.title}: questions and answers`} subtitle="" />}
    </>
  );
}
