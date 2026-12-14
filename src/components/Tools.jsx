import {
  FaSyncAlt,
  FaSearchPlus,
  FaKeyboard,
  FaSpellCheck,
  FaLightbulb,
  FaListOl,
  FaQuoteRight,
} from 'react-icons/fa';
import { Link } from '../lib/navigation.jsx';

import { tools } from '../data/siteData.js';
import { SectionHeading } from './common.jsx';
import Carousel from './Carousel.jsx';

const icons = {
  para: FaSyncAlt,
  plag: FaSearchPlus,
  essay: FaKeyboard,
  grammar: FaSpellCheck,
  thesis: FaLightbulb,
  diss: FaListOl,
  ref: FaQuoteRight,
};

export default function Tools() {
  return (
    <section className="section tools" id="academic-tools">
      <div className="container">
        <SectionHeading
          title="Smart Tools to Make Your Writing Easier"
          subtitle="Use our free tools any time — no sign-up needed."
        />
        <Carousel
          label="Free academic tools"
          perView={{ 0: 1, 560: 2, 900: 3, 1250: 4 }}
          autoplay={3000}
          className="reveal"
        >
          {tools.map((t) => {
            const Icon = icons[t.icon];
            return (
              <div key={t.title} className="tool-card">
                <div className="tool-icon">
                  <Icon />
                </div>
                <h3>{t.title}</h3>
                <p>{t.text}</p>
                <Link to={t.to} className="btn btn-outline btn-sm">
                  Check Now
                </Link>
              </div>
            );
          })}
        </Carousel>
      </div>
    </section>
  );
}
