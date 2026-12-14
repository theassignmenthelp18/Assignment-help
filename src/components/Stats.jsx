import { useEffect, useRef, useState } from 'react';
import { stats } from '../data/siteData.js';

function useStartOnView(threshold = 0.3) {
  const ref = useRef(null);
  const [started, setStarted] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setStarted(true);
          obs.disconnect();
        }
      },
      { threshold }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return [ref, started];
}

const format = (n, decimals) => (decimals ? n.toFixed(decimals) : Math.round(n).toLocaleString('en-GB'));

/*
 * Count-up number. The text is written straight to the DOM on each animation
 * frame, so the count-up costs no React re-renders.
 */
function Counter({ value, decimals = 0, suffix, start }) {
  const numberRef = useRef(null);

  useEffect(() => {
    if (!start || !numberRef.current) return undefined;
    const el = numberRef.current;
    const duration = 1600;
    const t0 = performance.now();
    let frame;
    const tick = (now) => {
      const p = Math.min((now - t0) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = format(value * eased, decimals);
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [start, value, decimals]);

  return (
    <span className="stat-value">
      <span ref={numberRef}>{format(0, decimals)}</span>
      {suffix}
    </span>
  );
}

export default function Stats() {
  const [ref, started] = useStartOnView();
  return (
    <section className="stats" ref={ref}>
      <div className="container">
        <h2 className="stats-title">These Numbers Speak of Our Success Story</h2>
        <div className="stats-grid">
          {stats.map((s, i) => (
            <div key={s.label} className="stat reveal" style={{ '--d': `${i * 100}ms` }}>
              <Counter value={s.value} decimals={s.decimals} suffix={s.suffix} start={started} />
              <span className="stat-label">{s.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
