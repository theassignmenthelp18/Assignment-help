import { Children, useCallback, useEffect, useRef, useState } from 'react';
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import useInView from '../hooks/useInView.js';
import { useHydrated } from '../lib/ssr.js';

/* Picks how many slides to show from a { minWidth: count } map, e.g. { 0: 1, 640: 2, 1000: 3 }. */
// Width assumed for the server-rendered HTML (the server cannot know the screen size).
const SERVER_WIDTH = 1200;

function usePerView(perView) {
  const countFor = useCallback(
    (width) => {
      let count = 1;
      Object.keys(perView)
        .map(Number)
        .sort((a, b) => a - b)
        .forEach((min) => {
          if (width >= min) count = perView[min];
        });
      return count;
    },
    [perView]
  );
  const pick = useCallback(() => countFor(window.innerWidth), [countFor]);

  // During hydration start from the server's layout, then switch to the real screen width.
  const hydrated = useHydrated();
  const [count, setCount] = useState(() => (hydrated ? pick() : countFor(SERVER_WIDTH)));
  useEffect(() => {
    setCount(pick());
    // Throttle resize handling to one update per animation frame.
    let frame = 0;
    const onResize = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setCount(pick()));
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', onResize);
    };
  }, [pick]);
  return count;
}

/**
 * Slick-style carousel: autoplay, loops back to the start, arrows, dots,
 * pause on hover and swipe/drag support.
 */
export default function Carousel({
  children,
  perView = { 0: 1, 640: 2, 1000: 3 },
  gap = 24,
  autoplay = 4000,
  arrows = true,
  dots = true,
  label = 'Carousel',
  className = '',
}) {
  const slides = Children.toArray(children);
  const visible = Math.min(usePerView(perView), slides.length);
  const maxIndex = Math.max(0, slides.length - visible);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [rootRef, onScreen] = useInView();
  const dragStart = useRef(null);

  // Keep the index valid when the number of visible slides changes.
  useEffect(() => {
    setIndex((i) => Math.min(i, maxIndex));
  }, [maxIndex]);

  // Step forward/back, wrapping around at either end.
  const go = useCallback(
    (dir) =>
      setIndex((i) => {
        const next = i + dir;
        if (next > maxIndex) return 0;
        if (next < 0) return maxIndex;
        return next;
      }),
    [maxIndex]
  );

  useEffect(() => {
    if (!autoplay || paused || !onScreen || maxIndex === 0) return undefined;
    const id = setInterval(() => go(1), autoplay);
    return () => clearInterval(id);
  }, [autoplay, paused, onScreen, maxIndex, go]);

  const onPointerDown = (e) => {
    dragStart.current = e.clientX;
  };
  const onPointerUp = (e) => {
    if (dragStart.current === null) return;
    const dx = e.clientX - dragStart.current;
    dragStart.current = null;
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
  };

  return (
    <div
      ref={rootRef}
      className={`carousel ${className}`}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => {
        setPaused(false);
        dragStart.current = null;
      }}
    >
      <div className="carousel-viewport" onPointerDown={onPointerDown} onPointerUp={onPointerUp}>
        <div
          className="carousel-track"
          style={{ '--per': visible, '--gap': `${gap}px`, '--i': index }}
        >
          {slides.map((slide, i) => (
            <div
              className="carousel-slide"
              key={slide.key ?? i}
              aria-hidden={i < index || i >= index + visible}
            >
              {slide}
            </div>
          ))}
        </div>
      </div>

      {arrows && maxIndex > 0 && (
        <>
          <button className="round-btn carousel-prev" onClick={() => go(-1)} aria-label="Previous">
            <FaChevronLeft />
          </button>
          <button className="round-btn carousel-next" onClick={() => go(1)} aria-label="Next">
            <FaChevronRight />
          </button>
        </>
      )}

      {dots && maxIndex > 0 && (
        <div className="dots">
          {Array.from({ length: maxIndex + 1 }, (_, i) => (
            <button
              key={i}
              className={i === index ? 'active' : ''}
              onClick={() => setIndex(i)}
              aria-label={`Go to slide ${i + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
