import { FaCalendarAlt, FaRegClock, FaEye, FaArrowRight } from 'react-icons/fa';
import { Link } from '../lib/navigation.jsx';

import { blogs } from '../data/siteData.js';
import { SectionHeading } from './common.jsx';

export default function Blogs() {
  return (
    <section className="section blogs" id="blogs">
      <div className="container">
        <SectionHeading
          title="Latest Blog By High Quality Assignment Experts"
          subtitle="Tips, topic ideas and step-by-step guides to help you write better."
        />
        <div className="blog-grid">
          {blogs.map((b, i) => (
            <article
              key={b.title}
              className={`blog-card reveal${i === 0 ? ' featured' : ''}`}
              style={{ '--d': `${i * 90}ms` }}
            >
              <div className="blog-thumb">
                <img src={b.image} alt="" width="700" height="467" loading="lazy" decoding="async" />
                <span className="blog-tag">{b.tag}</span>
              </div>
              <div className="blog-body">
                <div className="blog-meta">
                  <span>
                    <FaCalendarAlt /> {b.date}
                  </span>
                  <span>
                    <FaRegClock /> {b.read}
                  </span>
                  <span>
                    <FaEye /> {b.views.toLocaleString('en-GB')}
                  </span>
                </div>
                <h3>{b.title}</h3>
                <Link to={`/blog/${b.slug}`} className="read-more">
                  Read More <FaArrowRight />
                </Link>
              </div>
            </article>
          ))}
        </div>
        <div className="center">
          <Link to="/blog" className="btn btn-primary">
            View More Blogs
          </Link>
        </div>
      </div>
    </section>
  );
}
