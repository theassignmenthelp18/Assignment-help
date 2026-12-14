import { useOutletContext } from 'react-router-dom';
import { Link } from '../lib/navigation.jsx';
import { FaCheckCircle, FaCheck, FaArrowRight } from 'react-icons/fa';
import api from '../api/index.js';
import useApi from '../hooks/useApi.js';
import usePageTitle from '../hooks/usePageTitle.js';
import { designFor } from '../data/routes.js';
import { steps } from '../data/siteData.js';
import { Breadcrumbs, Loader, ErrorState } from '../components/ui.jsx';
import { Stars } from '../components/common.jsx';
import PriceCalculator from '../components/PriceCalculator.jsx';
import Faq from '../components/Faq.jsx';
import JoinBand from '../components/JoinBand.jsx';
import { serviceBasics } from './services/shared.jsx';
import AssignmentPage from './services/AssignmentPage.jsx';
import EssayPage from './services/EssayPage.jsx';
import DissertationPage from './services/DissertationPage.jsx';
import CourseworkPage from './services/CourseworkPage.jsx';
import HomeworkPage from './services/HomeworkPage.jsx';
import CaseStudyPage from './services/CaseStudyPage.jsx';

// One design per section of the Services menu; every other page type uses StandardPage.
const DESIGNS = {
  assignment: AssignmentPage,
  essay: EssayPage,
  dissertation: DissertationPage,
  coursework: CourseworkPage,
  homework: HomeworkPage,
  'case-study': CaseStudyPage,
};

const DEFAULT_HIGHLIGHTS = ['100% original, AI-free work', 'Ph.D. qualified subject experts', 'Free revisions and plagiarism report'];

function StepsStrip() {
  return (
    <section className="steps-strip" aria-label="How to order">
      <div className="container steps-strip-inner">
        {steps.map((s, i) => (
          <div key={s.title} className="steps-strip-item">
            <span className="steps-strip-num">{i + 1}</span>
            <div>
              <strong>{s.title}</strong>
              <p>{s.text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// Every service, subject, essay, dissertation, coursework, homework, case study, city and country page.
export default function ServicePage({ entry, region }) {
  const { openOffer } = useOutletContext();
  const { data, error, loading, reload } = useApi((o) => api.pages.get(entry.slug, region, o), [entry.slug, region]);
  usePageTitle(entry.title, data?.lead || `${entry.title}: expert help from qualified writers, plagiarism-free and on time.`);
  const basics = serviceBasics(entry, region);
  const Design = DESIGNS[designFor(entry, region)];
  const props = { entry, region, data, loading, error, reload, basics, openOffer };
  return Design ? <Design {...props} /> : <StandardPage {...props} />;
}

// The general layout for subject, city, country and other service pages.
function StandardPage({ entry, region, data, loading, error, reload, basics, openOffer }) {
  const { orderLink, crumbs, service, subject } = basics;
  return (
    <>
      <section className="svc-hero">
        <div className="container svc-hero-inner">
          <div className="svc-hero-copy">
            <Breadcrumbs items={crumbs} />
            <h1>{entry.title}</h1>
            <p className="svc-lead">{data?.lead || 'Expert help from qualified writers, written from scratch to your brief and delivered on time.'}</p>
            <ul className="svc-points">
              {(data?.highlights || DEFAULT_HIGHLIGHTS).map((h) => (
                <li key={h}>
                  <FaCheckCircle aria-hidden="true" /> {h}
                </li>
              ))}
            </ul>
            <div className="svc-cta">
              <Link to={orderLink} className="btn btn-accent btn-lg">
                Order Now
              </Link>
              <a href="#svc-details" className="btn btn-outline btn-lg">
                Learn more
              </a>
            </div>
            <div className="svc-rating">
              <Stars rating={5} /> <strong>4.8/5</strong> from 5,768 student reviews
            </div>
          </div>
          <PriceCalculator onMoreDiscounts={openOffer} defaultService={service} defaultSubject={subject} variant="request" />
        </div>
      </section>

      <section className="section svc-body" id="svc-details">
        <div className="container">
          {loading && <Loader block label="Loading page content…" />}
          {error && <ErrorState error={error} onRetry={reload} />}
          {data && (
            <div className="svc-grid">
              <article className="prose">
                <h2>About our {entry.title}</h2>
                {data.intro.map((p) => (
                  <p key={p.slice(0, 40)}>{p}</p>
                ))}
                {data.topics.length > 0 && (
                  <>
                    <h2>Topic ideas</h2>
                    <ol className="topic-list">
                      {data.topics.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ol>
                  </>
                )}
                <h2>What's included</h2>
                <div className="feature-grid">
                  {data.features.map((f) => (
                    <div className="mini-card" key={f.title}>
                      <FaCheck aria-hidden="true" />
                      <div>
                        <strong>{f.title}</strong>
                        <p>{f.text}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </article>
              <aside className="svc-aside">
                <div className="aside-card aside-cta">
                  <h3>Get started in minutes</h3>
                  <p>Share your brief, get an instant price and let a subject expert take it from there.</p>
                  <Link to={orderLink} className="btn btn-accent btn-block">
                    Order Now
                  </Link>
                </div>
                {data.related.length > 0 && (
                  <div className="aside-card">
                    <h3>Related services</h3>
                    <ul className="link-list">
                      {data.related.map((r) => (
                        <li key={r.path}>
                          <Link to={r.path}>{r.title}</Link>
                        </li>
                      ))}
                    </ul>
                    <Link to={region === 'us' ? '/us' : data.hub} className="read-more">
                      View all <FaArrowRight aria-hidden="true" />
                    </Link>
                  </div>
                )}
              </aside>
            </div>
          )}
        </div>
      </section>

      <StepsStrip />
      {data && <Faq items={data.faqs} title={`${entry.title}: FAQs`} />}
      <JoinBand />
    </>
  );
}
