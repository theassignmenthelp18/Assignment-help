import { FaFilePdf, FaDownload } from 'react-icons/fa';
import { Link } from '../lib/navigation.jsx';

import { samples } from '../data/siteData.js';
import { SectionHeading } from './common.jsx';
import Carousel from './Carousel.jsx';

export default function Samples() {
  return (
    <section className="section samples" id="samples">
      <div className="container">
        <SectionHeading
          title="Are You Ready to Try Our FREE Samples?"
          subtitle="See the quality of our work before you order."
        />
        <Carousel
          label="Free samples"
          perView={{ 0: 1, 700: 2, 1100: 3 }}
          autoplay={4000}
          className="reveal"
        >
          {samples.map((s) => (
            <article key={s.type} className="sample-card">
              <div className="sample-head">
                <FaFilePdf />
                <div>
                  <h3>{s.type}</h3>
                  <span>{s.subject}</span>
                </div>
              </div>
              <dl className="sample-meta">
                <div>
                  <dt>Pages</dt>
                  <dd>{s.pages}</dd>
                </div>
                <div>
                  <dt>Words</dt>
                  <dd>{s.words.toLocaleString('en-GB')}</dd>
                </div>
                <div>
                  <dt>Downloads</dt>
                  <dd>
                    <FaDownload /> {s.downloads.toLocaleString('en-GB')}
                  </dd>
                </div>
              </dl>
              <Link to={`/free-samples/${s.slug}`} className="btn btn-outline btn-block btn-sm">
                View Full Sample
              </Link>
            </article>
          ))}
        </Carousel>
        <div className="center">
          <Link to="/free-samples" className="btn btn-primary">
            View Free Samples Here!
          </Link>
        </div>
      </div>
    </section>
  );
}
