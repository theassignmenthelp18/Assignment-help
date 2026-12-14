import { FaUniversity, FaGraduationCap } from 'react-icons/fa';
import { universities } from '../data/siteData.js';
import Marquee from './Marquee.jsx';

export default function UniversitiesStrip() {
  return (
    <section className="unis" aria-label="Universities our students come from">
      <div className="container unis-inner">
        <p className="unis-title">
          <FaGraduationCap aria-hidden="true" />
          <span>
            <strong>Trusted by students</strong> from top universities
          </span>
        </p>
        <Marquee speed={40} className="unis-marquee">
          {universities.map((u) => (
            <span key={u} className="uni">
              <FaUniversity /> {u}
            </span>
          ))}
        </Marquee>
      </div>
    </section>
  );
}
