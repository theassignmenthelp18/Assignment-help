import { FaBolt } from 'react-icons/fa';
import { Link } from '../lib/navigation.jsx';


export default function CtaBanner({ onClaim }) {
  return (
    <section className="cta-banner">
      <div className="container">
        <div className="cta-inner reveal">
          <div className="cta-copy">
            <span className="cta-tag">
              <FaBolt /> Limited Time Offer
            </span>
            <h2>Grab High-Quality Documents at Most Affordable Rates</h2>
            <p>Join 10,000+ students who trust us. Get up to 51% OFF on your first order today.</p>
            <div className="cta-actions">
              <Link to="/order" className="btn btn-accent btn-lg">
                Order Now
              </Link>
              <button className="btn btn-ghost btn-lg" onClick={onClaim}>
                Claim Offer
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
