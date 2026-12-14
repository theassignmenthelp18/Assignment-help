import { useEffect, useRef, useState } from 'react';
import {
  FaRegFileAlt,
  FaUserGraduate,
  FaPenFancy,
  FaRegClock,
  FaSyncAlt,
  FaLock,
  FaTag,
  FaHeadset,
  FaShieldAlt,
  FaRegArrowAltCircleRight,
  FaStar,
  FaCheckCircle,
  FaGift,
  FaBolt,
} from 'react-icons/fa';
import { heroSlides } from '../data/siteData.js';
import useInView from '../hooks/useInView.js';
import { PhotoBadge } from './common.jsx';
import PriceCalculator from './PriceCalculator.jsx';
import { Link } from '../lib/navigation.jsx';


const pointIcons = {
  plag: FaRegFileAlt,
  writer: FaUserGraduate,
  ai: FaPenFancy,
  clock: FaRegClock,
  revise: FaSyncAlt,
  lock: FaLock,
  tag: FaTag,
  support: FaHeadset,
  secure: FaShieldAlt,
};

const badgeIcons = {
  star: FaStar,
  check: FaCheckCircle,
  grad: FaUserGraduate,
  file: FaRegFileAlt,
  gift: FaGift,
  bolt: FaBolt,
};
// First badge sits top-left of the photo, second bottom-right.
const badgePositions = ['tl', 'br'];

export default function Hero({ onMoreDiscounts }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [cardRef, onScreen] = useInView({ rootMargin: '0px' });
  const dragStart = useRef(null);
  const count = heroSlides.length;
  const go = (dir) => setIndex((i) => (i + dir + count) % count);

  // Autoplay only while the banner is visible and not hovered.
  useEffect(() => {
    if (paused || !onScreen) return undefined;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), 5500);
    return () => clearInterval(id);
  }, [paused, onScreen, count]);

  return (
    <section className="hero">
      <div className="container hero-inner">
        <div
          ref={cardRef}
          className={`hero-card${onScreen ? '' : ' is-paused'}`}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onPointerDown={(e) => {
            dragStart.current = e.clientX;
          }}
          onPointerUp={(e) => {
            if (dragStart.current === null) return;
            const dx = e.clientX - dragStart.current;
            dragStart.current = null;
            if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
          }}
        >
          <div className="hero-track" style={{ transform: `translateX(-${index * 100}%)` }}>
            {heroSlides.map((slide, i) => {
              const [before, bold, after] = slide.title;
              const Title = i === 0 ? 'h1' : 'h2';
              return (
                <div
                  key={slide.sub}
                  className={`hero-slide${i === index ? ' active' : ''}`}
                  aria-hidden={i !== index}
                >
                  <div className="hero-copy">
                    <Title className="hero-title">
                      {before}
                      <b>{bold}</b>
                      {after}
                    </Title>
                    <p className="hero-sub">{slide.sub}</p>
                    <ul className="hero-points">
                      {slide.points.map((p) => {
                        const Icon = pointIcons[p.icon];
                        return (
                          <li key={p.strong}>
                            <Icon />
                            <span>
                              <strong>{p.strong}</strong> {p.text}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                    <Link to="/order" className="btn btn-accent btn-hero" tabIndex={i === index ? 0 : -1}>
                      Get My Estimate <FaRegArrowAltCircleRight />
                    </Link>
                  </div>

                  <div className="hero-media">
                    <img
                      src={slide.image}
                      alt={slide.imageAlt}
                      width="800"
                      height="1000"
                      loading={i === 0 ? 'eager' : 'lazy'}
                      fetchpriority={i === 0 ? 'high' : 'low'}
                      decoding="async"
                      draggable="false"
                    />
                    {slide.badges.map((b, n) => (
                      <PhotoBadge key={b.text} icon={badgeIcons[b.icon]} pos={badgePositions[n]}>
                        {b.text}
                      </PhotoBadge>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hero-foot">
            <p className="hero-note">A practical starting point for your next academic task.</p>
          </div>

          <div className="hero-dots">
            {heroSlides.map((s, i) => (
              <button
                key={s.sub}
                className={i === index ? 'active' : ''}
                onClick={() => setIndex(i)}
                aria-label={`Show slide ${i + 1}`}
              />
            ))}
          </div>
        </div>

        <div className="calc-wrap">
          <div className="calc-bg" aria-hidden="true">
            <span>CALCULATOR</span>
            <span>CALCULATOR</span>
            <span>CALCULATOR</span>
          </div>
          <PriceCalculator onMoreDiscounts={onMoreDiscounts} variant="request" />
        </div>
      </div>
    </section>
  );
}
