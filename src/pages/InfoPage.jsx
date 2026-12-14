import { useOutletContext } from 'react-router-dom';
import { Link } from '../lib/navigation.jsx';
import { FaApple, FaGooglePlay, FaCheckCircle } from 'react-icons/fa';
import usePageTitle from '../hooks/usePageTitle.js';
import { INFO_PAGES } from '../data/pagesContent.js';
import { PageHeader } from '../components/ui.jsx';
import Stats from '../components/Stats.jsx';
import Guarantees from '../components/Guarantees.jsx';
import WhyChoose from '../components/WhyChoose.jsx';
import HowItWorks from '../components/HowItWorks.jsx';
import Faq from '../components/Faq.jsx';
import JoinBand from '../components/JoinBand.jsx';
import NotFoundPage from './NotFoundPage.jsx';

function AppBlock() {
  return (
    <section className="section">
      <div className="container app-block">
        <div>
          <h2>Get the app</h2>
          <p>Available for iPhone, iPad and Android phones.</p>
          <div className="store-buttons">
            <a href="#app-store" className="store-btn">
              <FaApple aria-hidden="true" />
              <span>
                <small>Download on the</small>App Store
              </span>
            </a>
            <a href="#google-play" className="store-btn">
              <FaGooglePlay aria-hidden="true" />
              <span>
                <small>Get it on</small>Google Play
              </span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

// About, Why Choose Us, Guarantee, How It Works, Vision & Mission, FAQ, Download App.
export default function InfoPage({ slug }) {
  const { openOffer } = useOutletContext();
  const page = INFO_PAGES[slug];
  usePageTitle(page?.title);
  if (!page) return <NotFoundPage />;

  const blocks = {
    stats: <Stats key="stats" />,
    guarantees: <Guarantees key="guarantees" />,
    why: <WhyChoose key="why" onGetDeal={openOffer} />,
    how: <HowItWorks key="how" />,
    faq: <Faq key="faq" />,
    app: <AppBlock key="app" />,
  };

  return (
    <>
      <PageHeader title={page.title} subtitle={page.subtitle} crumbs={[{ label: 'Home', to: '/' }, { label: page.title }]} />
      {page.sections.length > 0 && (
        <section className="section info-sections">
          <div className="container prose prose-wide">
            {page.sections.map((s) => (
              <section key={s.h}>
                <h2>{s.h}</h2>
                {s.p?.map((p) => (
                  <p key={p.slice(0, 30)}>{p}</p>
                ))}
                {s.list && (
                  <ul className="check-list">
                    {s.list.map((li) => (
                      <li key={li}>
                        <FaCheckCircle aria-hidden="true" /> {li}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
            <p>
              <Link to="/order" className="btn btn-accent">
                Place your order
              </Link>
            </p>
          </div>
        </section>
      )}
      {page.blocks.map((b) => blocks[b])}
      <JoinBand />
    </>
  );
}
