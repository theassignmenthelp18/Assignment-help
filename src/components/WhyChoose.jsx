import { useState } from 'react';
import {
  FaPhoneAlt,
  FaEnvelope,
  FaWhatsapp,
  FaCommentDots,
  FaGift,
  FaHeadset,
  FaUserGraduate,
} from 'react-icons/fa';
import { contact } from '../data/siteData.js';
import { SectionHeading, PhotoBadge } from './common.jsx';

const countries = [
  'India (+91)',
  'United Kingdom (+44)',
  'United States (+1)',
  'Canada (+1)',
  'Australia (+61)',
  'Malaysia (+60)',
  'UAE (+971)',
  'Singapore (+65)',
  'New Zealand (+64)',
];

export default function WhyChoose({ onGetDeal }) {
  const [expanded, setExpanded] = useState(false);
  const [country, setCountry] = useState(countries[0]);

  return (
    <section className="section why" id="why-choose-us">
      <div className="container">
        <SectionHeading title="Why India Students Choose Assignment Help Services?" />
        <p className="why-text reveal">
          Every student of any academic level dreams of scoring high grades in class and making an
          impression in front of their professor, but hardly any get that chance. This is when Instant
          Assignment Help comes into the picture and aids students in scoring their dream grades
          through the best assignment writing service India.
          {expanded && (
            <>
              {' '}
              The experienced team of Ph.D. writers follows your university guidelines, researches
              every topic in depth and delivers original, AI-free work on time. We are available 24/7,
              so whenever you are stuck you can simply drop a mail, text or call us.
            </>
          )}{' '}
          <button className="link-btn" onClick={() => setExpanded((e) => !e)}>
            {expanded ? 'Show less' : '...Know more'}
          </button>
        </p>

        <div className="why-grid">
          <div className="why-visual reveal">
            <img
              src="/images/expert-call.webp"
              alt="Academic expert talking to a student on the phone"
              width="1000"
              height="750"
              loading="lazy"
              decoding="async"
            />
            <PhotoBadge icon={FaHeadset} pos="tl">
              24/7 Support
            </PhotoBadge>
            <PhotoBadge icon={FaUserGraduate} pos="bl">
              4500+ Experts Online
            </PhotoBadge>
          </div>

          <div className="why-side">
            <h3>Talk to an expert right now</h3>
            <p className="muted">
              Drop a mail, text or call us. A subject expert replies within minutes.
            </p>
            <div className="contact-pills">
              <a href={contact.phoneHref}>
                <FaPhoneAlt /> Call
              </a>
              <a href={`mailto:${contact.email}`}>
                <FaEnvelope /> Mail
              </a>
              <a href={contact.whatsappHref} target="_blank" rel="noreferrer">
                <FaWhatsapp className="icon-whatsapp" /> WhatsApp
              </a>
            </div>

            <form className="assist-card" onSubmit={(e) => e.preventDefault()}>
              <h3>Get Free Assistance and save time!</h3>
              <div className="assist-fields">
                <select value={country} onChange={(e) => setCountry(e.target.value)} aria-label="Country">
                  {countries.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
                <a href={contact.whatsappHref} target="_blank" rel="noreferrer" className="btn btn-primary">
                  <FaCommentDots /> Chat Now
                </a>
              </div>
              <small>*Our experts are happy to help you anytime</small>
            </form>

            <div className="deal-card">
              <FaGift className="deal-icon" />
              <div>
                <strong>Extra 25% OFF</strong>
                <span>On Your First Purchase!</span>
              </div>
              <button className="btn btn-accent btn-sm" onClick={onGetDeal}>
                Get Deal
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
