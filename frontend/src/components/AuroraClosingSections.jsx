import { useEffect, useRef } from 'react';
import { ADVISOR_SECTION, DEGREE_VALIDITY, SAMPLE_CERTIFICATE } from '../data/degree';
import { useReducedMotion } from '../hooks/useReducedMotion';
import Footer from './Footer';
import LeadForm from './LeadForm';
import '../styles/auroraClosing.css';

const SVG_BASE = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: '1.9',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': 'true',
};

function FeatureIcon({ name }) {
  switch (name) {
    case 'globe':
      return (
        <svg {...SVG_BASE}>
          <circle cx="12" cy="12" r="9" />
          <path d="M3.5 9.5h17M3.5 14.5h17" />
          <path d="M12 3a13.5 13.5 0 0 1 0 18M12 3a13.5 13.5 0 0 0 0 18" />
        </svg>
      );
    case 'shield':
      return (
        <svg {...SVG_BASE}>
          <path d="M12 3l7.5 3v5.8c0 4.6-3.1 7.6-7.5 9.2-4.4-1.6-7.5-4.6-7.5-9.2V6L12 3z" />
          <path d="M8.8 12.2l2.2 2.2 4.4-4.6" />
        </svg>
      );
    case 'building':
    default:
      return (
        <svg {...SVG_BASE}>
          <path d="M3 20h18" />
          <path d="M5 20V9l7-4.5L19 9v11" />
          <path d="M9 20v-4.5a3 3 0 0 1 6 0V20" />
          <path d="M9 11h.01M15 11h.01M12 9h.01" />
        </svg>
      );
  }
}

function GradCapIcon() {
  return (
    <svg {...SVG_BASE}>
      <path d="M2.5 9.5L12 5l9.5 4.5L12 14 2.5 9.5z" />
      <path d="M6.5 11.7v4.4c0 1.4 2.5 2.7 5.5 2.7s5.5-1.3 5.5-2.7v-4.4" />
      <path d="M21 10v5.2" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3.5 8.2l3 3 6-6.2" />
    </svg>
  );
}

function ChatIcon() {
  return (
    <svg {...SVG_BASE}>
      <path d="M5.2 20l1-3.5A8 8 0 1 1 20 11.5a8 8 0 0 1-8 8 8.3 8.3 0 0 1-3.4-.7L5.2 20z" />
      <path d="M9.2 11.5h.01M12 11.5h.01M14.8 11.5h.01" />
    </svg>
  );
}

export default function AuroraClosingSections({ selectedProgramTitle, onNavigate }) {
  const reducedMotion = useReducedMotion();
  const rootRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    const nodes = Array.from(root.querySelectorAll('.au-fade'));
    if (reducedMotion || typeof IntersectionObserver === 'undefined') {
      nodes.forEach((n) => n.classList.add('is-in'));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.05, rootMargin: '0px 0px -20px 0px' }
    );

    nodes.forEach((n) => observer.observe(n));
    return () => observer.disconnect();
  }, [reducedMotion]);

  return (
    <div ref={rootRef} className="au-root">
      <div className="au-backdrop" aria-hidden="true">
        <div className="au-dot-grid" />
        <div className="au-glow au-glow--violet" />
        <div className="au-glow au-glow--cyan" />
        <div className="au-glow au-glow--pink" />
      </div>

      <div className="au-container">
        {/* SECTION 1: DEGREE VALIDITY */}
        <section id="about" className="au-sec au-validity" aria-labelledby="au-validity-heading">
          <div className="au-two-col">
            <div className="au-col-left">
              <div className="au-pill au-fade" style={{ '--au-d': '0ms' }}>
                <span className="au-gold-dot" aria-hidden="true" />
                <span>{DEGREE_VALIDITY.pill}</span>
              </div>

              <h2
                id="au-validity-heading"
                className="au-h1 au-fade"
                style={{ '--au-d': '80ms' }}
              >
                {DEGREE_VALIDITY.title}
              </h2>

              <p className="au-sub au-fade" style={{ '--au-d': '140ms' }}>
                {DEGREE_VALIDITY.subtitle}
              </p>

              <div className="au-feature-list">
                {DEGREE_VALIDITY.features.map((item, idx) => (
                  <article
                    key={item.id}
                    className="au-glass-card au-feature-card au-fade"
                    style={{ '--au-d': `${200 + idx * 80}ms` }}
                  >
                    <span className="au-streak" aria-hidden="true" />
                    <span className={`au-ic-tile au-ic-tile--${item.tone}`} aria-hidden="true">
                      <FeatureIcon name={item.icon} />
                    </span>
                    <div className="au-feature-copy">
                      <h3>{item.title}</h3>
                      <p>{item.description}</p>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            <div className="au-col-right au-fade" style={{ '--au-d': '260ms' }}>
              <div className="au-cert-stage">
                <div className="au-cert-float">
                  <span className="au-verified-pill">
                    <span className="au-verified-ic" aria-hidden="true">
                      <CheckIcon />
                    </span>
                    {SAMPLE_CERTIFICATE.verifiedLabel}
                  </span>

                  <div className="au-conic-frame au-cert-frame">
                    <div className="au-cert-inner">
                      <span className="au-cert-shine" aria-hidden="true" />
                      <span className="au-cert-brand">{SAMPLE_CERTIFICATE.university}</span>
                      <h3 className="au-cert-degree">{SAMPLE_CERTIFICATE.degreeTitle}</h3>
                      <p className="au-cert-body">{SAMPLE_CERTIFICATE.statement}</p>

                      <div className="au-seal" aria-hidden="true">
                        <span className="au-seal-ring" />
                        <span className="au-seal-core">
                          <GradCapIcon />
                        </span>
                      </div>

                      <p className="au-cert-id">{SAMPLE_CERTIFICATE.footerNote}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: TALK TO AN ADVISOR (Reusable Stepper LeadForm) */}
        <section id="apply" className="au-sec au-advisor" aria-labelledby="au-advisor-heading">
          <div className="au-two-col au-advisor-grid">
            <div className="au-advisor-left au-fade" style={{ '--au-d': '120ms' }}>
              <div className="au-pill">
                <span>{ADVISOR_SECTION.pill}</span>
              </div>

              <h2 id="au-advisor-heading" className="au-h2">
                {ADVISOR_SECTION.titleStart}
                <span className="au-grad-text">{ADVISOR_SECTION.titleAccent}</span>
              </h2>

              <p className="au-sub">{ADVISOR_SECTION.subtitle}</p>

              <a
                className="au-ghost-pill"
                href={ADVISOR_SECTION.whatsappHref}
                target="_blank"
                rel="noreferrer"
              >
                <span className="au-ghost-ic" aria-hidden="true">
                  <ChatIcon />
                </span>
                <span>{ADVISOR_SECTION.whatsappLabel}</span>
              </a>
            </div>

            <div className="au-advisor-right au-fade" style={{ '--au-d': '220ms' }}>
              <LeadForm content={ADVISOR_SECTION} defaultProgram={selectedProgramTitle} />
            </div>
          </div>
        </section>
      </div>

      {/* SECTION 3: DARK BLUE FOOTER */}
      <Footer variant="navy" onNavigate={onNavigate} />
    </div>
  );
}
