import useInView from '../hooks/useInView.js';

/**
 * Infinite scrolling strip (like the original's university-logo ticker).
 * The content is rendered twice and the track slides by exactly one copy,
 * so the loop is seamless. `vertical` scrolls up instead of left.
 * The animation pauses while the strip is off screen.
 */
export default function Marquee({
  children,
  speed = 30,
  reverse = false,
  vertical = false,
  className = '',
}) {
  const [ref, active] = useInView();
  return (
    <div
      ref={ref}
      className={`marquee${vertical ? ' vertical' : ''}${reverse ? ' reverse' : ''}${
        active ? '' : ' is-paused'
      } ${className}`}
      style={{ '--speed': `${speed}s` }}
    >
      <div className="marquee-track">
        <div className="marquee-group">{children}</div>
        <div className="marquee-group" aria-hidden="true">
          {children}
        </div>
      </div>
    </div>
  );
}
