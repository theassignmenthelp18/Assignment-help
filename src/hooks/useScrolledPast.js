import { useEffect, useState } from 'react';

/**
 * True once the page is scrolled past `offset` pixels.
 * Reads the scroll position at most once per animation frame and only
 * updates React state when the answer actually changes.
 */
export default function useScrolledPast(offset) {
  const [past, setPast] = useState(false);

  useEffect(() => {
    let frame = 0;
    let last = null;
    const check = () => {
      frame = 0;
      const next = window.scrollY > offset;
      if (next !== last) {
        last = next;
        setPast(next);
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    check();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
    };
  }, [offset]);

  return past;
}
