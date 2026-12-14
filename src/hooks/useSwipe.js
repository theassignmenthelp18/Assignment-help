import { useRef } from 'react';

/** Directional horizontal swipe handlers for touch/pointer carousels. */
export default function useSwipe(onSwipe) {
  const start = useRef(null);
  const resetSwipe = () => {
    start.current = null;
  };

  return {
    resetSwipe,
    swipeHandlers: {
      onPointerDown: (e) => {
        start.current = { x: e.clientX, y: e.clientY };
      },
      onPointerUp: (e) => {
        if (!start.current) return;
        const dx = e.clientX - start.current.x;
        const dy = e.clientY - start.current.y;
        start.current = null;
        if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.2) onSwipe(dx < 0 ? 1 : -1);
      },
      onPointerCancel: resetSwipe,
    },
  };
}
