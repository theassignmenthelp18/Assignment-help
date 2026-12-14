import { useState } from 'react';
import { FaCheck, FaArrowRight, FaFileAlt } from 'react-icons/fa';
import { services } from '../data/siteData.js';
import { SectionHeading } from './common.jsx';
import { Link } from '../lib/navigation.jsx';


export default function Services() {
  const [active, setActive] = useState(0);
  const s = services[active];

  return (
    <section className="section services" id="services">
      <div className="container">
        <SectionHeading
          title="Academic Writing Services We Offer"
          subtitle="Pick the help you need. Every order includes free revisions and a plagiarism report."
        />

        <div className="tabs reveal" role="tablist">
          {services.map((item, i) => (
            <button
              key={item.tab}
              role="tab"
              aria-selected={i === active}
              className={`tab${i === active ? ' active' : ''}`}
              onClick={() => setActive(i)}
            >
              {item.tab}
            </button>
          ))}
        </div>

        <div className="service-panel" role="tabpanel" key={s.tab}>
          <div className="service-copy">
            <h3>{s.title}</h3>
            <p>{s.description}</p>
            <ul className="feature-list">
              {s.features.map((f) => (
                <li key={f}>
                  <FaCheck /> {f}
                </li>
              ))}
            </ul>
            <div className="card-actions">
              <Link to={`/order?service=${encodeURIComponent(s.service)}`} className="btn btn-accent">
                {s.cta} <FaArrowRight />
              </Link>
              <Link to={s.to} className="btn btn-outline">
                Learn more
              </Link>
            </div>
          </div>
          <div className="service-art" aria-hidden="true">
            <div className="doc doc-back" />
            <div className="doc doc-front">
              <FaFileAlt />
              <span className="line w80" />
              <span className="line w60" />
              <span className="line w90" />
              <span className="line w70" />
              <span className="grade">A+</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
