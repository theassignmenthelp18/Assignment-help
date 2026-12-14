import {
  FaPhoneAlt,
  FaWhatsapp,
  FaEnvelope,
  FaCcVisa,
  FaCcMastercard,
  FaCcAmex,
  FaCcPaypal,
  FaApplePay,
  FaGooglePay,
  FaStar,
} from 'react-icons/fa';
import { Link } from '../lib/navigation.jsx';

import { contact, footer } from '../data/siteData.js';
import { Logo } from './Navbar.jsx';
import SocialIcons from './SocialIcons.jsx';

const payments = [
  { icon: FaCcVisa, label: 'Visa' },
  { icon: FaCcMastercard, label: 'Mastercard' },
  { icon: FaCcAmex, label: 'American Express' },
  { icon: FaCcPaypal, label: 'PayPal' },
  { icon: FaApplePay, label: 'Apple Pay' },
  { icon: FaGooglePay, label: 'Google Pay' },
];

export default function Footer() {
  return (
    <footer className="footer" id="contact-us">
      <div className="container">
        <div className="footer-searches">
          <h4>Top Searches</h4>
          <div className="search-links">
            {footer.topSearches.map(([label, to]) => (
              <Link key={label} to={to}>
                {label}
              </Link>
            ))}
          </div>
        </div>

        <div className="footer-grid">
          <div className="footer-brand">
            <Logo />
            <p>
              Trusted academic assistance for students in India and worldwide. Expert-written,
              AI-free and plagiarism-free work delivered on time.
            </p>
            <Link to="/reviews" className="footer-rating">
              <FaStar /> Rated <strong>4.8/5</strong> based on 1242+ Reviews
            </Link>
            <SocialIcons />
          </div>

          {footer.columns.map((col) => (
            <div key={col.title} className="footer-col">
              <h4>{col.title}</h4>
              <ul>
                {col.links.map(([label, to]) => (
                  <li key={label}>
                    <Link to={to}>{label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div className="footer-col">
            <h4>Contact Us</h4>
            <ul className="contact-list">
              <li>
                <a href={contact.phoneHref}>
                  <FaPhoneAlt /> {contact.phone}
                </a>
              </li>
              <li>
                <a href={contact.whatsappHref} target="_blank" rel="noreferrer">
                  <FaWhatsapp className="icon-whatsapp" /> {contact.phone}
                </a>
              </li>
              <li>
                <a href={`mailto:${contact.email}`}>
                  <FaEnvelope /> {contact.email}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} Assignment Help. All rights reserved.</p>
          <div className="payments" aria-label="Accepted payment methods">
            {payments.map(({ icon: Icon, label }) => (
              <Icon key={label} title={label} />
            ))}
          </div>
        </div>
        <p className="disclaimer">
          Disclaimer: The reference papers provided serve as model papers for students and are not to
          be submitted as they are. These papers are intended to be used for research and reference
          purposes only.
        </p>
      </div>
    </footer>
  );
}
