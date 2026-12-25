import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import '../styles/journeyStage.css';

const RING_RADIUS = 54;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export default function JourneyStage({ steps = [] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const itemRefs = useRef([]);

  if (!steps.length) return null;

  const activeStep = steps[activeIndex];
  const progress = (activeIndex + 1) / steps.length;
  const dashOffset = RING_CIRCUMFERENCE * (1 - progress);

  const goTo = (nextIdx, shouldFocus = false) => {
    const wrapped = (nextIdx + steps.length) % steps.length;
    setActiveIndex(wrapped);
    if (shouldFocus) {
      itemRefs.current[wrapped]?.focus();
    }
  };

  const handleListKeyDown = (e, idx) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      goTo(idx + 1, true);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      goTo(idx - 1, true);
    } else if (e.key === 'Home') {
      e.preventDefault();
      goTo(0, true);
    } else if (e.key === 'End') {
      e.preventDefault();
      goTo(steps.length - 1, true);
    }
  };

  return (
    <section
      id="learner-journey"
      className="sp-ab-sec sp-ab-sec--cream jstage-section"
      aria-labelledby="learner-journey-heading"
    >
      <div className="sp-ab-container">
        <div className="jstage-panel">
          <div className="jstage-header">
            <h2 id="learner-journey-heading" className="jstage-heading">
              Six Clear Steps from{' '}
              <span className="jstage-heading-accent">Discovery to Learning</span>
            </h2>
            <p className="jstage-subtext">
              Select any stage below to follow how learners progress from exploring programmes to
              accessing My Learning.
            </p>
          </div>

          <div className="jstage-grid">
            {/* Left: Immersive Stage */}
            <div className="jstage-stage">
              <div className="jstage-ring-wrap" aria-hidden="true">
                <svg className="jstage-ring-svg" viewBox="0 0 120 120">
                  <circle className="jstage-ring-track" cx="60" cy="60" r={RING_RADIUS} />
                  <circle
                    className="jstage-ring-arc"
                    cx="60"
                    cy="60"
                    r={RING_RADIUS}
                    strokeDasharray={RING_CIRCUMFERENCE}
                    strokeDashoffset={dashOffset}
                  />
                </svg>
                <span className="jstage-ring-num">{activeStep.num}</span>
              </div>

              <div key={activeStep.num} className="jstage-copy" aria-live="polite">
                <h3 className="jstage-step-title">{activeStep.title}</h3>
                <p className="jstage-step-desc">{activeStep.description}</p>
              </div>

              <div className="jstage-controls">
                <button
                  type="button"
                  className="jstage-nav-btn"
                  onClick={() => goTo(activeIndex - 1)}
                  aria-label="Previous step"
                >
                  <ChevronLeft size={19} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="jstage-nav-btn"
                  onClick={() => goTo(activeIndex + 1)}
                  aria-label="Next step"
                >
                  <ChevronRight size={19} aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Right: Roving-tabindex 6-step list */}
            <div className="jstage-list" role="group" aria-label="Learner journey steps">
              {steps.map((step, idx) => {
                const Icon = step.icon;
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={step.num}
                    ref={(el) => {
                      itemRefs.current[idx] = el;
                    }}
                    type="button"
                    className={`jstage-list-btn${isActive ? ' is-active' : ''}`}
                    tabIndex={isActive ? 0 : -1}
                    aria-current={isActive ? 'step' : undefined}
                    onClick={() => goTo(idx)}
                    onKeyDown={(e) => handleListKeyDown(e, idx)}
                  >
                    <span className="jstage-list-num">{step.num}</span>
                    <span className="jstage-list-icon" aria-hidden="true">
                      <Icon size={18} />
                    </span>
                    <span className="jstage-list-title">{step.title}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bottom: Glass Notice Card */}
          <div className="jstage-notice">
            <span className="jstage-notice-icon" aria-hidden="true">
              <Sparkles size={20} />
            </span>
            <div className="jstage-notice-body">
              <p className="jstage-notice-text">
                <strong>Enrolment &amp; Learning Access:</strong> Access to My Learning is
                provisioned only after your admission is approved, tuition payment is completed, and
                enrolment is confirmed.
              </p>
              <Link to="/admissions" className="jstage-guide-btn">
                <span>View Admissions Guide</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
