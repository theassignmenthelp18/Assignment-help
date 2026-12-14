import { Link } from '../lib/navigation.jsx';

import { FaSearchPlus, FaTags, FaShoppingBag, FaPhoneAlt, FaWhatsapp } from 'react-icons/fa';

/* Bottom navigation bar, shown on phones only (see .mobile-bar in index.css). */
export default function MobileBar({ onCallback, onChat }) {
  return (
    <nav className="mobile-bar" aria-label="Quick actions">
      <Link to="/plagiarism-checker">
        <FaSearchPlus />
        <span>Plagiarism</span>
      </Link>
      <Link to="/pricing">
        <FaTags />
        <span>Pricing</span>
      </Link>
      <Link to="/order" className="mobile-order">
        <FaShoppingBag />
        <span>Order Now</span>
      </Link>
      <button type="button" onClick={onCallback}>
        <FaPhoneAlt />
        <span>Call Back</span>
      </button>
      <button type="button" onClick={onChat}>
        <FaWhatsapp className="icon-whatsapp" />
        <span>Live Chat</span>
      </button>
    </nav>
  );
}
