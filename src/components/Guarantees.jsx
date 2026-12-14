import { FaPoundSign, FaClock, FaHeadset, FaLock } from 'react-icons/fa';
import { guarantees } from '../data/siteData.js';
import { SectionHeading } from './common.jsx';

const icons = { price: FaPoundSign, clock: FaClock, support: FaHeadset, lock: FaLock };

export default function Guarantees() {
  return (
    <section className="section guarantees" id="guarantees">
      <div className="container">
        <SectionHeading title="We Guarantee the Best Online Assignment Help India Service" />
        <div className="card-grid four">
          {guarantees.map((g, i) => {
            const Icon = icons[g.icon];
            return (
              <div key={g.title} className="feature-card reveal" style={{ '--d': `${i * 100}ms` }}>
                <div className="feature-icon">
                  <Icon />
                </div>
                <h3>{g.title}</h3>
                <p>{g.text}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
