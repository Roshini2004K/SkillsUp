import { useEffect, useRef, useState } from 'react';
import '../styles/whoWeAreSection.css';

const HEADLINE = 'A Learner-Focused Online Programme Discovery Platform';
const HEADLINE_WORDS = HEADLINE.split(' ');

const LEARNER_NODES = [
  { id: 'l1', cx: 88, cy: 62, label: 'Aspiring Learners', path: 'M 88 62 C 165 62, 185 165, 260 165', dur: '2.8s', begin: '0s', delayClass: 'wwa-path--d1', nodeClass: 'wwa-node--1' },
  { id: 'l2', cx: 64, cy: 165, label: 'Professionals', path: 'M 64 165 C 145 165, 175 165, 260 165', dur: '2.5s', begin: '0.7s', delayClass: 'wwa-path--d2', nodeClass: 'wwa-node--2' },
  { id: 'l3', cx: 88, cy: 268, label: 'Global Applicants', path: 'M 88 268 C 165 268, 185 165, 260 165', dur: '3.0s', begin: '1.3s', delayClass: 'wwa-path--d3', nodeClass: 'wwa-node--3' },
];

const UNIVERSITY_NODES = [
  { id: 'u1', cx: 432, cy: 62, label: 'Universities', path: 'M 260 165 C 335 165, 355 62, 432 62', dur: '2.9s', begin: '0.3s', delayClass: 'wwa-path--d4', nodeClass: 'wwa-node--4' },
  { id: 'u2', cx: 456, cy: 165, label: 'Programmes', path: 'M 260 165 C 345 165, 375 165, 456 165', dur: '2.6s', begin: '1.0s', delayClass: 'wwa-path--d5', nodeClass: 'wwa-node--5' },
  { id: 'u3', cx: 432, cy: 268, label: 'My Learning', path: 'M 260 165 C 335 165, 355 268, 432 268', dur: '3.1s', begin: '1.6s', delayClass: 'wwa-path--d6', nodeClass: 'wwa-node--6' },
];

export default function WhoWeAreSection({
  programmeCount = 30,
  disciplineCount = 8,
}) {
  const sectionRef = useRef(null);
  const cardRef = useRef(null);
  const svgRef = useRef(null);
  const hasAnimatedRef = useRef(false);

  const [inView, setInView] = useState(false);
  const [counts, setCounts] = useState([0, 0, 0]);

  const stats = [
    { target: programmeCount, suffix: '+', label: 'Online Programmes' },
    { target: disciplineCount, suffix: '', label: 'Academic Disciplines' },
    { target: 100, suffix: '%', label: 'Online Delivery' },
  ];

  // Trigger entrance animations & 1.6s ease-out stat count-up once at threshold 0.3
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const sectionEl = sectionRef.current;
    if (!sectionEl) return undefined;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      hasAnimatedRef.current = true;
      setInView(true);
      setCounts(stats.map((s) => s.target));
      if (svgRef.current && typeof svgRef.current.pauseAnimations === 'function') {
        svgRef.current.pauseAnimations();
      }
      return undefined;
    }

    let rafId = null;

    const startCountUp = () => {
      const duration = 1600;
      const startTime = performance.now();
      const targets = [programmeCount, disciplineCount, 100];

      const tick = (now) => {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / duration, 1);
        // Cubic ease-out
        const eased = 1 - Math.pow(1 - progress, 3);
        setCounts(targets.map((t) => Math.round(t * eased)));
        if (progress < 1) {
          rafId = window.requestAnimationFrame(tick);
        }
      };

      rafId = window.requestAnimationFrame(tick);
    };

    if (!('IntersectionObserver' in window)) {
      hasAnimatedRef.current = true;
      setInView(true);
      setCounts([programmeCount, disciplineCount, 100]);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !hasAnimatedRef.current) {
            hasAnimatedRef.current = true;
            setInView(true);
            startCountUp();
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.3 }
    );

    observer.observe(sectionEl);

    return () => {
      observer.disconnect();
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [programmeCount, disciplineCount]);

  const handlePointerMove = (e) => {
    const card = cardRef.current;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    card.style.setProperty('--mx', `${x.toFixed(2)}%`);
    card.style.setProperty('--my', `${y.toFixed(2)}%`);
  };

  return (
    <section
      id="who-we-are"
      ref={sectionRef}
      className={`wwa-section${inView ? ' is-in' : ''}`}
      aria-labelledby="who-we-are-heading"
    >
      <div
        ref={cardRef}
        className="wwa-card"
        onPointerMove={handlePointerMove}
      >
        <div className="wwa-dot-grid" aria-hidden="true" />
        <div className="wwa-cursor-glow" aria-hidden="true" />

        {/* Left Column */}
        <div className="wwa-content">
          <span className="wwa-eyebrow">
            <span className="wwa-eyebrow-dot" aria-hidden="true" />
            Who We Are
          </span>

          <h2 id="who-we-are-heading" className="wwa-headline" aria-label={HEADLINE}>
            {HEADLINE_WORDS.map((word, idx) => (
              <span
                key={`${word}-${idx}`}
                className="wwa-word"
                style={{
                  transitionDelay: `${idx * 70}ms`,
                  ...(idx >= HEADLINE_WORDS.length - 2 ? { color: '#c85b0f' } : {}),
                }}
                aria-hidden="true"
              >
                {word}
              </span>
            ))}
          </h2>

          <div className="wwa-copy-group">
            <p className="wwa-paragraph">
              Choosing the right higher-education qualification should be straightforward. SkillsPath
              brings together 100% online university programmes across diverse academic fields in one
              structured platform.
            </p>
            <p className="wwa-paragraph">
              We focus on clarity at every stage—helping you compare programmes, verify eligibility
              requirements, navigate admission steps, and transition smoothly into online learning
              once your enrolment is confirmed.
            </p>
          </div>

          <div className="wwa-divider" aria-hidden="true" />

          <div className="wwa-stats">
            {stats.map((stat, idx) => (
              <div key={stat.label} className="wwa-stat">
                <span className="wwa-stat-value">
                  {counts[idx]}
                  {stat.suffix}
                </span>
                <span className="wwa-stat-label">{stat.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Inline SVG Network */}
        <div className="wwa-visual">
          <svg
            ref={svgRef}
            className="wwa-svg"
            viewBox="0 0 520 330"
            role="img"
            aria-label="Network diagram showing learners connecting through SkillsPath to university programmes and online learning"
          >
            <title>
              SkillsPath Learner-to-University Network Diagram
            </title>

            <defs>
              <linearGradient
                id="wwa-connector-grad"
                gradientUnits="userSpaceOnUse"
                x1="64"
                y1="165"
                x2="456"
                y2="165"
              >
                <stop offset="0%" stopColor="#f07a22" />
                <stop offset="50%" stopColor="#6d3df0" />
                <stop offset="100%" stopColor="#0b1030" />
              </linearGradient>

              <radialGradient id="wwa-core-glow-grad" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#6d3df0" stopOpacity="0.34" />
                <stop offset="65%" stopColor="#6d3df0" stopOpacity="0.08" />
                <stop offset="100%" stopColor="#6d3df0" stopOpacity="0" />
              </radialGradient>

              <filter id="wwa-core-blur" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="12" />
              </filter>
            </defs>

            {/* Core ambient blurred glow */}
            <circle
              cx="260"
              cy="165"
              r="70"
              fill="url(#wwa-core-glow-grad)"
              filter="url(#wwa-core-blur)"
            />

            {/* 6 Curved Connector Paths */}
            {LEARNER_NODES.map((n) => (
              <path
                key={`path-${n.id}`}
                d={n.path}
                pathLength="1"
                className={`wwa-path ${n.delayClass}`}
              />
            ))}
            {UNIVERSITY_NODES.map((n) => (
              <path
                key={`path-${n.id}`}
                d={n.path}
                pathLength="1"
                className={`wwa-path ${n.delayClass}`}
              />
            ))}

            {/* Travelling Dots: Orange in toward core, Violet out to universities */}
            {LEARNER_NODES.map((n) => (
              <circle
                key={`dot-${n.id}`}
                r="4"
                fill="#f07a22"
                className="wwa-flow-dot"
              >
                <animateMotion
                  dur={n.dur}
                  begin={n.begin}
                  repeatCount="indefinite"
                  path={n.path}
                />
              </circle>
            ))}

            {UNIVERSITY_NODES.map((n) => (
              <circle
                key={`dot-${n.id}`}
                r="4"
                fill="#6d3df0"
                className="wwa-flow-dot"
              >
                <animateMotion
                  dur={n.dur}
                  begin={n.begin}
                  repeatCount="indefinite"
                  path={n.path}
                />
              </circle>
            ))}

            {/* Core pulsing rings */}
            <circle cx="260" cy="165" r="32" className="wwa-pulse-ring" />
            <circle cx="260" cy="165" r="32" className="wwa-pulse-ring wwa-pulse-ring--delayed" />

            {/* 3 Orange Learner Nodes (Left) */}
            {LEARNER_NODES.map((n) => (
              <g key={n.id} className={`wwa-node ${n.nodeClass}`}>
                <circle cx={n.cx} cy={n.cy} r="17" fill="#f07a22" />
                <circle cx={n.cx} cy={n.cy} r="6.5" fill="#ffffff" />
                <text
                  x={n.cx}
                  y={n.cy + 32}
                  textAnchor="middle"
                  className="wwa-node-label"
                >
                  {n.label}
                </text>
              </g>
            ))}

            {/* Central Violet SkillsPath Core */}
            <g className="wwa-node wwa-node--core">
              <circle cx="260" cy="165" r="32" fill="#6d3df0" />
              <circle cx="260" cy="165" r="11.5" fill="#ffffff" />
              <text
                x="260"
                y="216"
                textAnchor="middle"
                className="wwa-core-label"
              >
                SkillsPath
              </text>
              <text
                x="260"
                y="231"
                textAnchor="middle"
                className="wwa-node-sublabel"
              >
                Discovery Core
              </text>
            </g>

            {/* 3 Navy University Nodes (Right) */}
            {UNIVERSITY_NODES.map((n) => (
              <g key={n.id} className={`wwa-node ${n.nodeClass}`}>
                <circle cx={n.cx} cy={n.cy} r="17" fill="#0b1030" />
                <circle cx={n.cx} cy={n.cy} r="6.5" fill="#ffffff" />
                <text
                  x={n.cx}
                  y={n.cy + 32}
                  textAnchor="middle"
                  className="wwa-node-label"
                >
                  {n.label}
                </text>
              </g>
            ))}
          </svg>
        </div>
      </div>
    </section>
  );
}
