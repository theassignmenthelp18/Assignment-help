import { useEffect, useRef, useState } from 'react';

/**
 * Tracks whether an element is on screen AND the browser tab is visible.
 * Used to pause autoplay sliders and scrolling strips while nobody can see
 * them, so the page does no background work while you scroll elsewhere.
 */
export default function useInView({ rootMargin = '100px' } = {}) {
  const ref = useRef(null);
  const [onScreen, setOnScreen] = useState(true);
  // Starts "visible" (as on the server); the real tab state is read once the page is live.
  const [tabVisible, setTabVisible] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) return undefined;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), {
      rootMargin,
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [rootMargin]);

  useEffect(() => {
    const onVisibility = () => setTabVisible(!document.hidden);
    onVisibility();
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  return [ref, onScreen && tabVisible];
}
