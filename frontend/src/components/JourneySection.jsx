import { useEffect, useRef, useState } from 'react';
import { JOURNEY_STEPS, WEEKLY_ACTIVITIES, WEEKLY_TOTAL } from '../data/journey';
import { useReducedMotion } from '../hooks/useReducedMotion';
import '../styles/journey.css';

// Donut geometry (SVG viewBox is 200 x 200)
const RADIUS = 78;
const STROKE = 18;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
// Arc gap between segments; must exceed STROKE so round caps don't touch.
const GAP = STROKE + 6;

// Animation timeline (ms)
const DONUT_START = 900;
const DONUT_DURATION = 1400;
const ROW_STAGGER = 120;

function formatHours(h) {
  return `${Number.isInteger(h) ? h : h.toFixed(1)} ${h === 1 ? 'hr' : 'hrs'}`;
}

/** Build proportional donut segments; each draws in sequence across DONUT_DURATION. */
function buildSegments(activities) {
  const total = activities.reduce((sum, a) => sum + a.hours, 0) || 1;
  let start = 0;
  return activities.map((a) => {
    const fraction = a.hours / total;
    const length = Math.max(0.01, fraction * CIRCUMFERENCE - GAP);
    const segment = {
      color: a.color,
      length,
      // Rotate so 0 is at 12 o'clock, plus half a gap so segments sit centred in their slot
      rotation: -90 + start * 360 + ((GAP / 2) / CIRCUMFERENCE) * 360,
      delay: DONUT_START + start * DONUT_DURATION,
      duration: fraction * DONUT_DURATION,
    };
    start += fraction;
    return segment;
  });
}

const EDITORIAL_PURPLE_SHADES = ['#2E1A86', '#5B3DF0', '#7C63F4', '#B9AAFA'];

export default function JourneySection({
  id = 'learning',
  steps = JOURNEY_STEPS,
  activities = WEEKLY_ACTIVITIES,
  total = WEEKLY_TOTAL,
  headingTag = 'h2',
  variant = 'default',
}) {
  const sectionRef = useRef(null);
  const reducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(reducedMotion);

  // Reveal once when 10% of the section enters the viewport
  useEffect(() => {
    if (reducedMotion) {
      setVisible(true);
      return undefined;
    }
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [reducedMotion]);

  const segments = buildSegments(activities);
  const rowsStart = DONUT_START + DONUT_DURATION;
  const Heading = headingTag === 'h1' ? 'h1' : 'h2';
  const headingId = `${id}-heading`;

  if (variant === 'editorial') {
    const editorialActivities = activities.map((a, idx) => ({
      ...a,
      purpleColor: EDITORIAL_PURPLE_SHADES[idx % EDITORIAL_PURPLE_SHADES.length],
    }));
    const editorialSegments = buildSegments(
      editorialActivities.map((a) => ({ ...a, color: a.purpleColor }))
    );

    return (
      <section
        ref={sectionRef}
        id={id}
        className={`su-jr-sec su-reveal${visible ? ' is-visible' : ''}`}
        aria-labelledby={headingId}
      >
        <div className="su-wrap">
          <div className="su-sec-head">
            <div className="su-sec-head-copy">
              <div className="su-eyebrow">Your academic journey</div>
              <Heading id={headingId} className="su-h2">
                Learning that fits your life
              </Heading>
              <p className="su-lead">
                Four simple steps from your first application to completing your program.
              </p>
            </div>
          </div>

          <div className="su-jr-timeline-wrap">
            <div className="su-jr-rail" aria-hidden="true">
              <span className="su-jr-rail-fill" />
            </div>

            <div className="su-jr-steps">
              {steps.map((step, i) => (
                <article
                  key={step.title}
                  className="su-jr-card su-stagger"
                  style={{ '--su-delay': `${i * 75}ms` }}
                >
                  <div className="su-jr-step-head">
                    <span className="su-jr-num" aria-hidden="true">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="su-jr-node-dot" aria-hidden="true" />
                  </div>
                  <h3 className="su-jr-title">
                    <span className="jr-sr">Step {i + 1}: </span>
                    {step.title}
                  </h3>
                  <p className="su-jr-text">{step.description}</p>
                </article>
              ))}
            </div>
          </div>

          <div className="su-jr-panel su-stagger" style={{ '--su-delay': '180ms' }}>
            <div className="su-jr-ring">
              <svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
                <circle className="su-jr-track" cx="100" cy="100" r={RADIUS} strokeWidth={STROKE} />
                {editorialSegments.map((s, idx) => (
                  <circle
                    key={s.color + s.rotation}
                    className="su-jr-seg"
                    cx="100"
                    cy="100"
                    r={RADIUS}
                    stroke={s.color}
                    strokeWidth={STROKE}
                    strokeDasharray={`${s.length} ${CIRCUMFERENCE}`}
                    style={{
                      '--len': s.length,
                      '--seg-delay': `${Math.round(idx * 130)}ms`,
                    }}
                    transform={`rotate(${s.rotation} 100 100)`}
                  />
                ))}
              </svg>
              <div className="su-jr-ring-label">
                <strong>{total.value}</strong>
                <span>{total.label}</span>
              </div>
            </div>

            <div>
              <span className="su-jr-panel-tag">Powered by LearnSpace</span>
              <h3 className="su-jr-panel-title">A typical week, around your job</h3>
              <ul className="su-jr-rows">
                {editorialActivities.map((a) => (
                  <li key={a.label} className="su-jr-row">
                    <span
                      className="su-jr-swatch"
                      style={{ background: a.purpleColor }}
                      aria-hidden="true"
                    />
                    <span className="su-jr-row-label">{a.label}</span>
                    <span className="su-jr-row-detail">
                      {a.detail} · {formatHours(a.hours)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      id={id}
      className={`jr-sec${visible ? ' is-visible' : ''}`}
      aria-labelledby={headingId}
    >
      <div className="jr-container">
        <div className="jr-header">
          <span className="jr-pill jr-fade" style={{ '--d': '0ms' }}>
            Your academic journey
          </span>
          <Heading id={headingId} className="jr-heading jr-fade" style={{ '--d': '80ms' }}>
            Learning that fits <span className="jr-grad">your life</span>
          </Heading>
          <p className="jr-sub jr-fade" style={{ '--d': '160ms' }}>
            Four simple steps from your first application to completing your program.
          </p>
        </div>

        <div className="jr-steps">
          {steps.map((step, i) => (
            <article
              key={step.title}
              className="jr-card"
              tabIndex={0}
              style={{
                '--d': `${300 + i * 120}ms`,
                '--card-accent': step.color,
                '--card-stroke': step.stroke,
              }}
            >
              <span className="jr-num" aria-hidden="true">
                {String(i + 1).padStart(2, '0')}
              </span>
              <h3 className="jr-card-title">
                <span className="jr-sr">Step {i + 1}: </span>
                {step.title}
              </h3>
              <p className="jr-card-text">{step.description}</p>
            </article>
          ))}
        </div>

        <div className="jr-panel" style={{ '--d': `${300 + steps.length * 120}ms` }}>
          <div className="jr-ring">
            <svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
              <circle className="jr-track" cx="100" cy="100" r={RADIUS} strokeWidth={STROKE} />
              {segments.map((s) => (
                <circle
                  key={s.color + s.rotation}
                  className="jr-seg"
                  cx="100"
                  cy="100"
                  r={RADIUS}
                  stroke={s.color}
                  strokeWidth={STROKE}
                  strokeDasharray={`${s.length} ${CIRCUMFERENCE}`}
                  transform={`rotate(${s.rotation} 100 100)`}
                  style={{
                    '--len': s.length,
                    '--seg-delay': `${s.delay}ms`,
                    '--seg-dur': `${s.duration}ms`,
                  }}
                />
              ))}
            </svg>
            <div className="jr-ring-label">
              <strong>{total.value}</strong>
              <span>{total.label}</span>
            </div>
          </div>

          <div className="jr-panel-body">
            <span className="jr-pill">Powered by LearnSpace</span>
            <h3 className="jr-panel-title">A typical week, around your job</h3>
            <ul className="jr-rows">
              {activities.map((a, i) => (
                <li
                  key={a.label}
                  className="jr-row"
                  style={{
                    '--d': `${rowsStart + i * ROW_STAGGER}ms`,
                    '--row-accent': a.textColor || a.color,
                    '--row-tint': a.bg,
                  }}
                >
                  <span className="jr-swatch" style={{ background: a.color }} aria-hidden="true" />
                  <span className="jr-row-label">{a.label}</span>
                  <span className="jr-row-detail">
                    {a.detail} · {formatHours(a.hours)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
