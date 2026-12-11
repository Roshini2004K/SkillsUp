import { isValidElement, useEffect, useRef, useState } from 'react';
import { ADVANTAGE_FEATURES } from '../data/advantageFeatures';
import { useCardTilt } from '../hooks/useCardTilt';
import { useReducedMotion } from '../hooks/useReducedMotion';
import slide3 from '../assets/hero/slide-3.jpg';
import '../styles/advantage.css';

const SVG_PROPS = {
  viewBox: '0 0 28 28',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: '1.85',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': 'true',
};

/**
 * Two-tone decorative SVG icons.
 * Stroke uses the card's accent color (`currentColor`); tinted fills use `--adv-icon-fill` (22% opacity).
 */
function AdvantageIcon({ icon }) {
  if (isValidElement(icon)) {
    return icon;
  }

  switch (icon) {
    case 'flexible':
      // Calendar + clock
      return (
        <svg {...SVG_PROPS}>
          <path
            d="M4.5 9.5h15V7.5a2 2 0 0 0-2-2h-11a2 2 0 0 0-2 2v2z"
            fill="var(--adv-icon-fill)"
            stroke="none"
          />
          <path d="M13 21.5H6.5a2 2 0 0 1-2-2v-12a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2V11" />
          <path d="M8.5 3.5v3.2M15.5 3.5v3.2M4.5 9.5h15" />
          <circle cx="18.8" cy="18.8" r="5.2" fill="var(--adv-icon-fill)" />
          <path d="M18.8 16.3v2.6l1.7 1.1" />
        </svg>
      );

    case 'faculty':
      // Graduation cap
      return (
        <svg {...SVG_PROPS}>
          <path d="M2.5 11.2L14 5.5l11.5 5.7L14 16.8 2.5 11.2z" fill="var(--adv-icon-fill)" />
          <path
            d="M7.2 13.7v5.2c0 1.7 3 3.4 6.8 3.4s6.8-1.7 6.8-3.4v-5.2"
            fill="var(--adv-icon-fill)"
          />
          <path d="M23.5 12.2v6.6" />
          <circle cx="23.5" cy="20" r="1.2" fill="currentColor" stroke="none" />
        </svg>
      );

    case 'practical':
      // Target + arrow
      return (
        <svg {...SVG_PROPS}>
          <circle cx="13.2" cy="14.8" r="9" />
          <circle cx="13.2" cy="14.8" r="5.3" fill="var(--adv-icon-fill)" />
          <circle cx="13.2" cy="14.8" r="1.8" fill="currentColor" stroke="none" />
          <path d="M24 4l-9.6 9.6" />
          <path d="M20.2 4H24v3.8" />
          <path d="M14.4 10.6v3h3" />
        </svg>
      );

    case 'curriculum':
      // Open book
      return (
        <svg {...SVG_PROPS}>
          <path
            d="M14 7.8c-2.2-1.7-5.3-2.3-8.8-2a1.3 1.3 0 0 0-1.2 1.3v13a1.2 1.2 0 0 0 1.3 1.2c3.3-.2 6.3.4 8.7 2V7.8z"
            fill="var(--adv-icon-fill)"
          />
          <path
            d="M14 7.8c2.2-1.7 5.3-2.3 8.8-2a1.3 1.3 0 0 1 1.2 1.3v13a1.2 1.2 0 0 1-1.3 1.2c-3.3-.2-6.3.4-8.7 2V7.8z"
            fill="var(--adv-icon-fill)"
          />
          <path d="M7.3 11.2h3.4M7.3 14.8h3.4M17.3 11.2h3.4M17.3 14.8h3.4" />
        </svg>
      );

    case 'support':
      // Chat bubble + heart
      return (
        <svg {...SVG_PROPS}>
          <path d="M5.5 22.8l1.2-4.1A8.8 8.8 0 0 1 4 12.6C4 7.7 8.5 4 14 4s10 3.7 10 8.6-4.5 8.6-10 8.6a11 11 0 0 1-4.1-.8l-4.4 2.4z" />
          <path
            d="M14 17.4s-4.2-2.6-4.2-5.4a2.4 2.4 0 0 1 4.2-1.5 2.4 2.4 0 0 1 4.2 1.5c0 2.8-4.2 5.4-4.2 5.4z"
            fill="var(--adv-icon-fill)"
          />
        </svg>
      );

    case 'digital':
    default:
      // Laptop + play
      return (
        <svg {...SVG_PROPS}>
          <rect x="4.5" y="5.5" width="19" height="13.2" rx="2.2" fill="var(--adv-icon-fill)" />
          <path d="M2.5 21.5h23" />
          <path d="M12.2 9.4l5.2 2.7-5.2 2.7V9.4z" fill="currentColor" strokeLinejoin="round" />
        </svg>
      );
  }
}

export default function AdvantageSection({
  features = ADVANTAGE_FEATURES,
  eyebrow = 'The SkillsPath advantage',
  heading = 'Learning designed around your ambitions',
  headingTag = 'h2',
  id = 'why',
  variant = 'default',
}) {
  const sectionRef = useRef(null);
  const reducedMotion = useReducedMotion();
  const [inView, setInView] = useState(reducedMotion);
  const { onPointerMove, onPointerLeave } = useCardTilt(4);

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
    if (rect.top < window.innerHeight && rect.bottom > 0) {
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
      { threshold: 0.01, rootMargin: '0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [reducedMotion]);

  const HeadingTag = headingTag === 'h1' ? 'h1' : 'h2';
  const headingId = `${id}-heading`;

  if (variant === 'editorial') {
    return (
      <section
        ref={sectionRef}
        id={id}
        className={`su-adv-sec su-reveal${inView ? ' is-visible' : ''}`}
        aria-labelledby={headingId}
      >
        <div className="su-wrap">
          <div className="su-adv-layout">
            <div className="su-adv-intro su-stagger" style={{ '--su-delay': '40ms' }}>
              <div>
                {eyebrow && <div className="su-eyebrow">{eyebrow}</div>}
                <HeadingTag id={headingId} className="su-h2">
                  {heading}
                </HeadingTag>
                <p className="su-lead">
                  Structured postgraduate education designed for working professionals balancing
                  career commitments, academic rigour, and measurable outcomes.
                </p>
              </div>

              <div className="su-adv-photo-frame">
                <img
                  src={slide3}
                  alt="Postgraduate learners collaborating during a seminar discussion"
                  loading="lazy"
                  decoding="async"
                />
                <div className="su-adv-photo-tint" aria-hidden="true" />
                <div className="su-adv-photo-badge">
                  <strong>LearnSpace · Hybrid Cohort Model</strong>
                  <span>MBA &amp; PGD</span>
                </div>
              </div>
            </div>

            <div className="su-adv-grid">
              {features.map((feature, idx) => (
                <article
                  key={feature.title}
                  className={`su-adv-card su-stagger${idx === 0 ? ' su-adv-card--accent' : ''}`}
                  style={{ '--su-delay': `${Math.min(idx * 65, 325)}ms` }}
                >
                  <div className="su-adv-icon" aria-hidden="true">
                    <AdvantageIcon icon={feature.icon} />
                  </div>
                  <h3 className="su-adv-title">{feature.title}</h3>
                  <p className="su-adv-desc">{feature.description}</p>
                </article>
              ))}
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
      className={`adv-sec${inView ? ' is-visible' : ''}`}
      aria-labelledby={headingId}
    >
      {/* Drifting ambient color blobs behind section content */}
      <div className="adv-backdrop" aria-hidden="true">
        <span className="adv-blob adv-blob--purple" />
        <span className="adv-blob adv-blob--pink" />
        <span className="adv-blob adv-blob--blue" />
      </div>

      <div className="adv-container">
        <div className="adv-header">
          {eyebrow && (
            <div className="adv-eyebrow">
              <span className="adv-eyebrow-dot" aria-hidden="true" />
              <span>{eyebrow}</span>
            </div>
          )}
          <HeadingTag id={headingId} className="adv-heading">
            {heading}
          </HeadingTag>
        </div>

        <div className="adv-grid">
          {features.map((feature, index) => (
            <article
              key={feature.title}
              className="adv-card"
              tabIndex={0}
              style={{
                '--adv-accent': feature.color,
                '--adv-i': index,
              }}
              onPointerMove={onPointerMove}
              onPointerLeave={onPointerLeave}
            >
              {/* Top 4px accent bar sweeping in from left */}
              <span className="adv-card-bar" aria-hidden="true" />
              {/* Pointer-following soft radial glow */}
              <span className="adv-card-glow" aria-hidden="true" />

              <div className="adv-card-content">
                <div className="adv-icon-tile" aria-hidden="true">
                  <AdvantageIcon icon={feature.icon} />
                </div>
                <h3 className="adv-card-title">{feature.title}</h3>
                <p className="adv-card-desc">{feature.description}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
