import { FaQuoteLeft, FaMapMarkerAlt } from 'react-icons/fa';
import { testimonials } from '../data/siteData.js';
import { SectionHeading, Stars, Avatar } from './common.jsx';
import Carousel from './Carousel.jsx';

export default function Testimonials() {
  return (
    <section className="section testimonials" id="reviews">
      <div className="container">
        <SectionHeading
          title="Student Testimonials"
          subtitle="Rated 4.8/5 by thousands of students across India and beyond."
        />
        <Carousel
          label="Student testimonials"
          perView={{ 0: 1, 900: 2, 1350: 3 }}
          autoplay={5000}
          className="reveal"
        >
          {testimonials.map((t) => (
            <figure key={t.name} className="testimonial-card">
              <span className="quote-badge" aria-hidden="true">
                <FaQuoteLeft />
              </span>
              <blockquote>{t.text}</blockquote>
              <figcaption>
                <Avatar name={t.name} size={48} />
                <div>
                  <strong>{t.name}</strong>
                  <span className="loc">
                    <FaMapMarkerAlt /> {t.location}
                  </span>
                </div>
                <Stars rating={t.rating} />
              </figcaption>
            </figure>
          ))}
        </Carousel>
      </div>
    </section>
  );
}
