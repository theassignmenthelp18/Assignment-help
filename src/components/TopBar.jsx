import { FaWhatsapp, FaPhoneAlt, FaEnvelope } from 'react-icons/fa';
import { Link } from '../lib/navigation.jsx';

import { contact } from '../data/siteData.js';
import SocialIcons from './SocialIcons.jsx';

export default function TopBar() {
  return (
    <div className="topbar">
      <div className="container topbar-inner">
        <div className="topbar-contact">
          <a href={contact.whatsappHref} target="_blank" rel="noreferrer" aria-label="WhatsApp" className="tb-wa">
            <FaWhatsapp />
          </a>
          <a href={contact.phoneHref}>
            <FaPhoneAlt className="tb-icon" /> {contact.phone}
          </a>
          <span className="tb-divider hide-sm" />
          <a href={`mailto:${contact.email}`} className="hide-sm">
            <FaEnvelope className="tb-icon" /> {contact.email}
          </a>
        </div>
        <div className="topbar-right">
          <div className="topbar-promo">
            <span className="hide-xs">Have an assignment brief?</span>
            <Link to="/order" className="save-badge">Get an estimate</Link>
          </div>
          <span className="tb-divider topbar-socials" />
          <SocialIcons small className="topbar-socials" />
        </div>
      </div>
    </div>
  );
}
