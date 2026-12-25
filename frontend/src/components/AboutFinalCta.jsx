import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Award, BookOpen, Compass, Globe, GraduationCap } from 'lucide-react';
import '../styles/aboutFinalCta.css';

export default function AboutFinalCta() {
  const svgRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
      svgRef.current &&
      typeof svgRef.current.pauseAnimations === 'function'
    ) {
      svgRef.current.pauseAnimations();
    }
  }, []);

  return (
    <section
      id="final-cta"
      className="cta-section"
      aria-labelledby="about-final-cta-heading"
    >
      <div className="cta-banner">
        <div className="cta-particles" aria-hidden="true">
          <span className="cta-dot cta-dot--1" />
          <span className="cta-dot cta-dot--2" />
          <span className="cta-dot cta-dot--3" />
          <span className="cta-dot cta-dot--4" />
          <span className="cta-dot cta-dot--5" />
        </div>

        <div className="cta-grid">
          {/* Left Column: Content */}
          <div className="cta-copy">
            <span className="cta-badge">
              <span className="cta-badge-dot" aria-hidden="true" />
              START EXPLORING
            </span>

            <h2 id="about-final-cta-heading" className="cta-heading">
              Your Next Chapter Starts With the{' '}
              <span className="cta-heading-accent">Right Choice.</span>
            </h2>

            <p className="cta-desc">
              Explore 100% online university programmes across diverse academic disciplines and
              qualification levels. Find an opportunity that aligns with your ambitions and take
              your next step with confidence.
            </p>

            <div className="cta-actions">
              <Link to="/courses" className="cta-btn cta-btn--primary">
                <span>Explore Programmes</span>
                <ArrowRight size={17} className="cta-btn-ic" aria-hidden="true" />
              </Link>
              <Link to="/contact" className="cta-btn cta-btn--secondary">
                <span>Contact Us</span>
              </Link>
            </div>
          </div>

          {/* Right Column: Abstract Education Visual */}
          <div className="cta-visual" aria-hidden="true">
            <div className="cta-sphere" />

            <svg ref={svgRef} className="cta-svg-lines" viewBox="0 0 440 350">
              <defs>
                <linearGradient id="cta-line-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#c4b5fd" stopOpacity="0.65" />
                  <stop offset="100%" stopColor="#6d3df0" stopOpacity="0.25" />
                </linearGradient>
              </defs>

              <path
                d="M 85 65 C 195 65, 225 165, 345 165"
                fill="none"
                stroke="url(#cta-line-grad)"
                strokeWidth="1.75"
                strokeDasharray="4 5"
              />
              <path
                d="M 345 165 C 245 175, 200 285, 115 285"
                fill="none"
                stroke="url(#cta-line-grad)"
                strokeWidth="1.75"
              />

              <circle r="3.5" fill="#c4b5fd">
                <animateMotion
                  dur="4.5s"
                  repeatCount="indefinite"
                  path="M 85 65 C 195 65, 225 165, 345 165"
                />
              </circle>
              <circle r="3.5" fill="#a78bfa">
                <animateMotion
                  dur="5.2s"
                  begin="1.2s"
                  repeatCount="indefinite"
                  path="M 345 165 C 245 175, 200 285, 115 285"
                />
              </circle>
            </svg>

            <div className="cta-glass-card cta-glass-card--1">
              <span className="cta-card-ic">
                <GraduationCap size={18} />
              </span>
              <div>
                <p className="cta-card-title">100% Online Degrees</p>
                <p className="cta-card-sub">UG, PG &amp; Executive tracks</p>
              </div>
            </div>

            <div className="cta-glass-card cta-glass-card--2">
              <span className="cta-card-ic">
                <Compass size={18} />
              </span>
              <div>
                <p className="cta-card-title">Guided Admissions</p>
                <p className="cta-card-sub">Clear eligibility &amp; steps</p>
              </div>
            </div>

            <div className="cta-glass-card cta-glass-card--3">
              <span className="cta-card-ic">
                <BookOpen size={18} />
              </span>
              <div>
                <p className="cta-card-title">My Learning Access</p>
                <p className="cta-card-sub">Structured digital campus</p>
              </div>
            </div>

            <span className="cta-float-icon cta-float-icon--top">
              <Globe size={16} />
            </span>
            <span className="cta-float-icon cta-float-icon--bottom">
              <Award size={16} />
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
