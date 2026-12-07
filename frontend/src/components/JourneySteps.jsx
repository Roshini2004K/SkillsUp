import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { JOURNEY_STEPS_DATA, JOURNEY_STEPS_HEADER } from '../data/journeySteps';
import { useReducedMotion } from '../hooks/useReducedMotion';
import '../styles/journeySteps.css';

// Vertical gap between the bottom of each 46px node circle and the top edge of its block
const NODE_RADIUS = 23;
const NODE_CLEARANCE = 20;
const PATH_START_MS = 520;
const PATH_DURATION_MS = 2200;

const ICON_SVG_PROPS = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: '1.85',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': 'true',
};

function StepIcon({ name }) {
  switch (name) {
    case 'compass':
      return (
        <svg {...ICON_SVG_PROPS}>
          <circle cx="12" cy="12" r="9" />
          <polygon points="15.8 8.2 13.7 13.7 8.2 15.8 10.3 10.3 15.8 8.2" />
          <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'document':
      return (
        <svg {...ICON_SVG_PROPS}>
          <path d="M14 3.5H7.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8.5L14 3.5z" />
          <path d="M14 3.5v5h4.5" />
          <path d="M9.2 14.2l2 2 3.8-4.2" />
        </svg>
      );
    case 'laptop':
      return (
        <svg {...ICON_SVG_PROPS}>
          <rect x="4" y="5" width="16" height="11.5" rx="2" />
          <path d="M2 19.5h20" />
          <polygon points="10.5 8.6 15.2 10.8 10.5 13" fill="currentColor" strokeLinejoin="round" />
        </svg>
      );
    case 'cap':
    default:
      return (
        <svg {...ICON_SVG_PROPS}>
          <path d="M2.5 9.5L12 5l9.5 4.5L12 14 2.5 9.5z" />
          <path d="M6.5 11.7v4.6c0 1.5 2.5 2.9 5.5 2.9s5.5-1.4 5.5-2.9v-4.6" />
          <path d="M21 10v5.5" />
        </svg>
      );
  }
}

/**
 * Compute smooth SVG staircase path (normalized to 0..1000 x 0..1000) and
 * exact node coordinates/delays from live measured block positions.
 */
function computePathGeometry(stageEl, blockEls) {
  if (!stageEl || !blockEls.length) return null;

  const stageRect = stageEl.getBoundingClientRect();
  if (!stageRect.width || !stageRect.height) return null;

  const validBlocks = blockEls.filter(Boolean);
  if (validBlocks.length !== blockEls.length) return null;

  const W = stageRect.width;
  const H = stageRect.height;

  const rawNodes = validBlocks.map((el) => {
    const rect = el.getBoundingClientRect();
    const cx = rect.left - stageRect.left + rect.width / 2;
    const topY = rect.top - stageRect.top;
    const cy = topY - NODE_CLEARANCE - NODE_RADIUS;
    return { cx, cy, width: rect.width };
  });

  // Gentle ascending lead-in from the lower-left edge into Node 01
  const leadIn = {
    cx: Math.max(12, rawNodes[0].cx - rawNodes[0].width * 0.44),
    cy: rawNodes[0].cy + 34,
  };

  const allPoints = [leadIn, ...rawNodes];

  // Build smooth cubic Bezier curve passing directly through every node center
  const toX = (x) => ((x / W) * 1000).toFixed(2);
  const toY = (y) => ((y / H) * 1000).toFixed(2);

  let d = `M ${toX(allPoints[0].cx)} ${toY(allPoints[0].cy)}`;
  for (let i = 0; i < allPoints.length - 1; i += 1) {
    const p0 = allPoints[i];
    const p1 = allPoints[i + 1];
    const dx = (p1.cx - p0.cx) * 0.46;
    const c1x = p0.cx + dx;
    const c1y = p0.cy;
    const c2x = p1.cx - dx;
    const c2y = p1.cy;
    d += ` C ${toX(c1x)} ${toY(c1y)}, ${toX(c2x)} ${toY(c2y)}, ${toX(p1.cx)} ${toY(p1.cy)}`;
  }

  // Compute cumulative distance fractions so each node pops in when the progress stroke reaches it
  const cumDists = [0];
  for (let i = 1; i < allPoints.length; i += 1) {
    const seg = Math.hypot(
      allPoints[i].cx - allPoints[i - 1].cx,
      allPoints[i].cy - allPoints[i - 1].cy
    );
    cumDists.push(cumDists[i - 1] + seg);
  }
  const totalDist = cumDists[cumDists.length - 1] || 1;

  const nodes = rawNodes.map((node, idx) => {
    const fraction = cumDists[idx + 1] / totalDist;
    const delayMs = Math.round(PATH_START_MS + fraction * PATH_DURATION_MS);
    return {
      left: node.cx,
      top: node.cy,
      delayMs,
    };
  });

  return { d, nodes };
}

export default function JourneySteps({
  steps = JOURNEY_STEPS_DATA,
  eyebrow = JOURNEY_STEPS_HEADER.eyebrow,
  heading = JOURNEY_STEPS_HEADER.heading,
  description = JOURNEY_STEPS_HEADER.description,
  goalLabel = JOURNEY_STEPS_HEADER.goalLabel,
  id = 'journey-steps',
}) {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const blockRefs = useRef([]);
  const maskId = useId().replace(/:/g, '');
  const reducedMotion = useReducedMotion();

  const [inView, setInView] = useState(reducedMotion);
  const [geometry, setGeometry] = useState(null);

  const measure = useCallback(() => {
    if (typeof window === 'undefined' || window.innerWidth <= 980) {
      setGeometry(null);
      return;
    }
    const next = computePathGeometry(
      stageRef.current,
      blockRefs.current.slice(0, steps.length)
    );
    setGeometry(next);
  }, [steps.length]);

  // Measure path & node coordinates after layout, on resize, and once fonts settle
  useLayoutEffect(() => {
    measure();

    const stageEl = stageRef.current;
    let ro = null;
    if (stageEl && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measure);
      ro.observe(stageEl);
      blockRefs.current.slice(0, steps.length).forEach((el) => {
        if (el) ro.observe(el);
      });
    }

    window.addEventListener('resize', measure, { passive: true });
    let cancelled = false;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) measure();
      });
    }

    return () => {
      cancelled = true;
      if (ro) ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [measure, steps.length]);

  // Scroll-into-view trigger (run once)
  useEffect(() => {
    if (reducedMotion) {
      setInView(true);
      return undefined;
    }

    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return undefined;
    }

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92 && rect.bottom > 0) {
      setInView(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [reducedMotion]);

  const headingId = `${id}-heading`;

  return (
    <section
      ref={sectionRef}
      id={id}
      className={`js-sec${inView ? ' is-visible' : ''}`}
      aria-labelledby={headingId}
    >
      <div className="js-container">
        <div className="js-header">
          <span className="js-pill js-fade" style={{ '--js-d': '0ms' }}>
            {eyebrow}
          </span>
          <h1 id={headingId} className="js-heading js-fade" style={{ '--js-d': '90ms' }}>
            {heading}
          </h1>
          <p className="js-desc js-fade" style={{ '--js-d': '180ms' }}>
            {description}
          </p>
        </div>

        <div ref={stageRef} className="js-stage">
          {/* Desktop ascending dotted path calculated from live block tops */}
          {geometry && (
            <>
              <svg
                className="js-path-svg"
                viewBox="0 0 1000 1000"
                preserveAspectRatio="none"
                aria-hidden="true"
                focusable="false"
              >
                <defs>
                  <mask
                    id={`js-mask-${maskId}`}
                    maskUnits="userSpaceOnUse"
                    x="0"
                    y="0"
                    width="1000"
                    height="1000"
                  >
                    <path
                      className="js-path-reveal"
                      d={geometry.d}
                      pathLength="1"
                      vectorEffect="non-scaling-stroke"
                    />
                  </mask>
                </defs>

                <path
                  className="js-path-base"
                  d={geometry.d}
                  vectorEffect="non-scaling-stroke"
                />
                <path
                  className="js-path-progress"
                  d={geometry.d}
                  vectorEffect="non-scaling-stroke"
                  mask={`url(#js-mask-${maskId})`}
                />
              </svg>

              <div className="js-nodes" aria-hidden="true">
                {steps.map((step, idx) => {
                  const pos = geometry.nodes[idx];
                  if (!pos) return null;
                  const isLast = idx === steps.length - 1;

                  return (
                    <div
                      key={step.number}
                      className={`js-node-anchor${isLast ? ' is-goal' : ''}`}
                      style={{
                        left: `${pos.left}px`,
                        top: `${pos.top}px`,
                        '--node-delay': `${pos.delayMs}ms`,
                      }}
                    >
                      <span
                        className={`js-node js-node--${step.tone}`}
                        style={{ backgroundColor: step.colorVar }}
                      >
                        {step.number}
                      </span>
                      {isLast && <span className="js-goal-pill">{goalLabel}</span>}
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* Ascending 4-column staircase blocks */}
          <div className="js-grid">
            {steps.map((step, idx) => (
              <article
                key={step.number}
                ref={(el) => {
                  blockRefs.current[idx] = el;
                }}
                className={`js-block js-block--${step.tone}`}
                tabIndex={0}
                style={{
                  '--step-h': `${step.minHeight}px`,
                  '--step-delay': `${240 + idx * 180}ms`,
                }}
              >
                <div className="js-icon-tile" aria-hidden="true">
                  <StepIcon name={step.icon} />
                </div>
                <span className="js-step-label">STEP {step.number}</span>
                <h3 className="js-block-title">{step.title}</h3>
                <p className="js-block-desc">{step.description}</p>
              </article>
            ))}
          </div>

          <div className="js-baseline" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
