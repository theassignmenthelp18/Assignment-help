import { useEffect } from 'react';

const mark = (el) => el.setAttribute('data-revealed', '');

// Server-rendered HTML that React has not attached to yet (e.g. a page section whose script is
// still loading) has no React key on its elements. Adding the attribute there would make React
// see HTML it did not render, so those elements wait until React has taken them over.
const attached = (el) => Object.keys(el).some((key) => key.startsWith('__reactFiber$'));
const MAX_WAIT_MS = 10000;

/**
 * Fades `.reveal` elements in when they scroll into view (CSS: .reveal[data-revealed]).
 * Watches the whole page, so content added later (new routes, API data) works too.
 *
 * A data attribute is used instead of a class on purpose: React rewrites an
 * element's className whenever its classes change, which would wipe an added
 * class and hide the element again. React never touches attributes it did not set.
 */
export default function useScrollReveal() {
  useEffect(() => {
    const pending = '.reveal:not([data-revealed])';

    if (!('IntersectionObserver' in window)) {
      const revealAll = () => document.querySelectorAll(pending).forEach(mark);
      revealAll();
      const mo = new MutationObserver(revealAll);
      mo.observe(document.body, { childList: true, subtree: true });
      return () => mo.disconnect();
    }

    // In view but not yet attached by React: checked again on the next frames.
    const waiting = new Set();
    let frame = 0;
    const started = performance.now();
    const flush = () => {
      frame = 0;
      waiting.forEach((el) => {
        if (attached(el) || performance.now() - started > MAX_WAIT_MS || !el.isConnected) {
          if (el.isConnected) mark(el);
          waiting.delete(el);
        }
      });
      if (waiting.size) frame = requestAnimationFrame(flush);
    };

    // threshold 0: very tall elements still reveal as soon as they enter the screen.
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          io.unobserve(entry.target);
          if (attached(entry.target)) mark(entry.target);
          else {
            waiting.add(entry.target);
            if (!frame) frame = requestAnimationFrame(flush);
          }
        }),
      { threshold: 0, rootMargin: '0px 0px -40px 0px' }
    );

    const watch = (node) => {
      if (node.nodeType !== 1) return;
      if (node.matches(pending)) io.observe(node);
      node.querySelectorAll(pending).forEach((el) => io.observe(el));
    };
    watch(document.body);
    const mo = new MutationObserver((records) => records.forEach((r) => r.addedNodes.forEach(watch)));
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      cancelAnimationFrame(frame);
      mo.disconnect();
      io.disconnect();
    };
  }, []);
}
