import { useEffect, useRef, useState } from 'react';
import { FaClipboardList, FaCreditCard, FaInbox, FaPlayCircle, FaChevronRight } from 'react-icons/fa';
import { steps } from '../data/siteData.js';
import useInView from '../hooks/useInView.js';
import { SectionHeading, PhotoBadge } from './common.jsx';
import { Link } from '../lib/navigation.jsx';


const icons = [FaClipboardList, FaCreditCard, FaInbox];
const STEP_MS = 2500; // how long each step stays active before moving on

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/*
 * "3 Simple Steps" with a video per step, like the original site:
 * steps on the left (accordion), the active step's video on the right.
 */
export default function HowItWorks() {
  const [active, setActive] = useState(0);
  const [cycle, setCycle] = useState(0); // restarts the progress bar on manual clicks
  const [hovered, setHovered] = useState(false);
  const [seen, setSeen] = useState(false);
  // Read after the page loads: the server-rendered HTML assumes motion is allowed.
  const [reducedMotion, setReducedMotion] = useState(false);
  useEffect(() => setReducedMotion(prefersReducedMotion()), []);
  const [sectionRef, onScreen] = useInView({ rootMargin: '300px' });
  const videoRefs = useRef([]);
  const remainingRef = useRef(STEP_MS);
  const startedAtRef = useRef(0);

  const running = onScreen && !hovered && !reducedMotion;

  // Don't download any video until the section is close to the screen.
  useEffect(() => {
    if (onScreen) setSeen(true);
  }, [onScreen]);

  // Reset remaining time when the active step or manual cycle changes.
  useEffect(() => {
    remainingRef.current = STEP_MS;
  }, [active, cycle]);

  // Auto-advance to the next step while keeping pause/resume synced with the progress bar.
  useEffect(() => {
    if (!running) return undefined;
    startedAtRef.current = performance.now();
    const wait = Math.max(50, remainingRef.current);
    const id = setTimeout(() => {
      remainingRef.current = STEP_MS;
      setActive((i) => (i + 1) % steps.length);
    }, wait);
    return () => {
      clearTimeout(id);
      if (startedAtRef.current) {
        remainingRef.current = Math.max(0, remainingRef.current - (performance.now() - startedAtRef.current));
      }
    };
  }, [running, active, cycle]);

  // Play only the active video, and only while the section is visible.
  useEffect(() => {
    videoRefs.current.forEach((video, i) => {
      if (!video) return;
      if (i === active && seen && onScreen && !reducedMotion) {
        if (video.paused) {
          video.currentTime = 0;
          video.play().catch(() => {
            /* autoplay can be blocked; the poster image stays visible */
          });
        }
      } else if (!video.paused) {
        video.pause();
      }
    });
  }, [active, seen, onScreen, reducedMotion]);

  const select = (i) => {
    setActive(i);
    setCycle((c) => c + 1);
  };

  return (
    <section className="section how" id="how-it-works" ref={sectionRef}>
      <div className="container">
        <SectionHeading title="3 Simple Steps to Place Your First Order!" />

        <div className="how-grid">
          <ol
            className={`how-steps reveal${running ? '' : ' is-paused'}`}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
          >
            {steps.map((step, i) => {
              const Icon = icons[i];
              const isActive = i === active;
              return (
                <li key={step.title} className={`how-step${isActive ? ' active' : ''}`}>
                  <button
                    className="how-step-head"
                    onClick={() => select(i)}
                    aria-expanded={isActive}
                    aria-controls={`how-step-${i}`}
                  >
                    <span className="how-step-icon">
                      <Icon />
                    </span>
                    <span className="how-step-meta">
                      <small>STEP {i + 1}</small>
                      <strong>{step.title}</strong>
                    </span>
                    <span className="how-step-arrow" aria-hidden="true">
                      <FaChevronRight />
                    </span>
                  </button>
                  <div className="how-step-body" id={`how-step-${i}`}>
                    <p>{step.text}</p>
                  </div>
                  {isActive && !reducedMotion && (
                    <span
                      key={`${active}-${cycle}`}
                      className="how-step-progress"
                      style={{ animationDuration: `${STEP_MS}ms` }}
                      aria-hidden="true"
                    />
                  )}
                </li>
              );
            })}
          </ol>

          <div className="how-video reveal" style={{ '--d': '120ms' }}>
            <div className="how-video-frame">
              {steps.map((step, i) => (
                <video
                  key={step.video}
                  ref={(el) => {
                    videoRefs.current[i] = el;
                  }}
                  className={i === active ? 'active' : ''}
                  src={seen ? step.video : undefined}
                  poster={step.poster}
                  muted
                  loop
                  playsInline
                  preload={i === active || i === (active + 1) % steps.length ? 'auto' : 'metadata'}
                  aria-label={`Step ${i + 1}: ${step.title}`}
                />
              ))}
              <PhotoBadge icon={FaPlayCircle} pos="tl">
                Step {active + 1} of {steps.length}: {steps[active].title}
              </PhotoBadge>
            </div>
          </div>
        </div>

        <div className="center">
          <Link to="/order" className="btn btn-accent btn-lg">
            Order Now
          </Link>
        </div>
      </div>
    </section>
  );
}
