import { useEffect, useState } from 'react';
import { JOURNEY_STEPS, WEEKLY_ACTIVITIES, WEEKLY_TOTAL } from '../data/journey';
import { HOW_IT_WORKS_STEPS } from '../data/sections';
import { useReducedMotion } from '../hooks/useReducedMotion';

// Donut geometry (SVG viewBox is 200 x 200)
const RADIUS = 78;
const STROKE = 18;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
// Arc gap between segments; must exceed STROKE so round caps don't touch.
const GAP = STROKE + 6;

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
      rotation: -90 + start * 360 + ((GAP / 2) / CIRCUMFERENCE) * 360,
    };
    start += fraction;
    return segment;
  });
}

const EDITORIAL_DONUT_COLORS = ['#7C3AED', '#22D3EE', '#4B5563', '#C4B5FD'];

const STITCH_TONES = ['primary', 'coral', 'orange', 'success'];
const STITCH_SUBTITLES = [
  'Duration & intake',
  '100% online delivery',
  'Semester or module tasks',
  'Academic structure',
];
const STITCH_SCALES = [0.08, 0.38, 0.68, 1];
const STITCH_WEEK_WIDTHS = ['75%', '75%', '40%', '26%'];

function JourneyIcon({ index }) {
  const props = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.85',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
  };

  switch (index) {
    case 0:
      return (
        <svg {...props}>
          <path d="M14 4H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9z" />
          <path d="M14 4v5h5" />
          <path d="m9 14 2 2 4-4" />
        </svg>
      );
    case 1:
      return (
        <svg {...props}>
          <rect x="3" y="4.5" width="18" height="12" rx="2" />
          <path d="M8 20.5h8M12 16.5v4" />
        </svg>
      );
    case 2:
      return (
        <svg {...props}>
          <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
          <path d="m8 10 3 2.5L8 15M12.5 15h3.5" />
        </svg>
      );
    case 3:
    default:
      return (
        <svg {...props}>
          <circle cx="12" cy="9" r="5" />
          <path d="M9.5 13.5 8 21l4-2.2 4 2.2-1.5-7.5" />
        </svg>
      );
  }
}

function CheckCircleIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="m8.8 12.2 2.2 2.2 4.2-4.4" />
    </svg>
  );
}

export default function JourneySection({
  id = 'learning',
  variant = 'default',
  steps = JOURNEY_STEPS,
  activities = WEEKLY_ACTIVITIES,
  total = WEEKLY_TOTAL,
  headingTag = 'h2',
}) {
  const reducedMotion = useReducedMotion();
  const [activeStep, setActiveStep] = useState(0);
  const [stepPaused, setStepPaused] = useState(false);
  const [stepNonce, setStepNonce] = useState(0);
  const [activeWeekIdx, setActiveWeekIdx] = useState(0);

  useEffect(() => {
    if (reducedMotion || stepPaused || steps.length <= 1) {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setActiveStep((prev) => (prev + 1) % steps.length);
    }, 3500);
    return () => window.clearTimeout(timer);
  }, [reducedMotion, stepPaused, activeStep, stepNonce, steps.length]);

  const Heading = headingTag === 'h1' ? 'h1' : 'h2';
  const headingId = `${id}-heading`;

  if (variant === 'stitch') {
    const currentStep = steps[activeStep] || steps[0];
    const currentFallback = HOW_IT_WORKS_STEPS[activeStep];
    const currentTone = STITCH_TONES[activeStep % STITCH_TONES.length];
    const trackScale = STITCH_SCALES[activeStep] ?? 1;
    const activeWeekItem = activities[activeWeekIdx] || activities[0];

    return (
      <section
        id={id}
        className="sh-jr"
        aria-labelledby={headingId}
      >
        <div className="sh-container">
          <div className="sh-sec-head sh-sec-head--split">
            <div className="sh-sec-head__copy">
              <Heading id={headingId} className="sh-sec-title">
                Make Time for <span className="sh-title-accent">Learning</span>
              </Heading>
              <p className="sh-sec-lead">
                Review each programme’s duration, schedule, and online learning arrangements before applying to plan around your personal and work commitments.
              </p>
            </div>
            <span className="sh-jr__hint">Click any stage to explore</span>
          </div>

          <div
            className="sh-jr__timeline"
            onMouseEnter={() => setStepPaused(true)}
            onMouseLeave={() => setStepPaused(false)}
            onFocusCapture={() => setStepPaused(true)}
            onBlurCapture={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) {
                setStepPaused(false);
              }
            }}
          >
            <div className="sh-jr__rail" aria-hidden="true">
              <span
                className="sh-jr__rail-fill"
                style={{ transform: `scaleX(${trackScale})` }}
              />
            </div>

            <div className="sh-jr__tabs" role="tablist" aria-label="Academic journey steps">
              {steps.map((step, i) => {
                const isActive = i === activeStep;
                const tone = STITCH_TONES[i % STITCH_TONES.length];
                const num = String(i + 1).padStart(2, '0');
                return (
                  <button
                    key={step.title}
                    type="button"
                    role="tab"
                    id={`sh-jr-tab-${i}`}
                    aria-selected={isActive}
                    aria-controls={`sh-jr-panel-${i}`}
                    className={`sh-jr__tab is-tone-${tone}${isActive ? ' is-active' : ''}`}
                    onClick={() => {
                      setActiveStep(i);
                      setStepNonce((n) => n + 1);
                    }}
                  >
                    <span className="sh-jr__tab-head">
                      <span className="sh-jr__tab-icon">
                        <JourneyIcon index={i} />
                      </span>
                      <span className="sh-jr__tab-num">{num}</span>
                    </span>
                    <span className="sh-jr__tab-copy">
                      <strong>{step.title}</strong>
                      <span>{STITCH_SUBTITLES[i] || 'Guided stage'}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="sh-jr__split">
            <article
              key={activeStep}
              id={`sh-jr-panel-${activeStep}`}
              role="tabpanel"
              aria-labelledby={`sh-jr-tab-${activeStep}`}
              className={`sh-jr__detail is-tone-${currentTone}`}
            >
              <div className="sh-jr__detail-top">
                <span className="sh-jr__step-pill">
                  Step {String(activeStep + 1).padStart(2, '0')} · {currentStep?.title}
                </span>
                <h3>{currentStep?.description}</h3>
                {currentFallback?.description &&
                  currentFallback.description !== currentStep?.description && (
                    <p>{currentFallback.description}</p>
                  )}
              </div>

              <div className="sh-jr__bullets">
                <div className="sh-jr__bullet">
                  <span className="sh-jr__bullet-ic">
                    <CheckCircleIcon />
                  </span>
                  <span>
                    {activeStep === 0
                      ? 'Check programme duration & eligibility'
                      : activeStep === 1
                        ? 'Online study materials & scheduled sessions'
                        : activeStep === 2
                          ? 'Semester & module coursework requirements'
                          : 'Complete assessments per academic calendar'}
                  </span>
                </div>
                <div className="sh-jr__bullet">
                  <span className="sh-jr__bullet-ic">
                    <CheckCircleIcon />
                  </span>
                  <span>
                    {activeStep === 0
                      ? '100% Online delivery arrangements'
                      : activeStep === 1
                        ? 'Plan study hours around work & family'
                        : activeStep === 2
                          ? 'Structured milestones across terms'
                          : 'Qualification awarded upon university completion'}
                  </span>
                </div>
              </div>
            </article>

            <div className="sh-jr__week">
              <div className="sh-jr__week-head">
                <div>
                  <h3>Illustrative weekly study plan</h3>
                  <p className="sh-jr__week-sub">
                    {activeWeekItem
                      ? `${activeWeekItem.label}: ${activeWeekItem.detail} · ${formatHours(activeWeekItem.hours)} (varies by programme)`
                      : 'Select a block to preview how weekly study time can be planned'}
                  </p>
                </div>
                <span className="sh-jr__week-total">
                  {total.value} {total.label === 'hours a week' ? 'hrs/wk' : total.label}
                </span>
              </div>

              <div className="sh-jr__week-list">
                {activities.map((act, idx) => {
                  const tone = STITCH_TONES[idx % STITCH_TONES.length];
                  const isActive = idx === activeWeekIdx;
                  const barWidth = STITCH_WEEK_WIDTHS[idx] || '50%';
                  return (
                    <button
                      key={act.label}
                      type="button"
                      className={`sh-jr__week-row is-tone-${tone}${isActive ? ' is-active' : ''}`}
                      onMouseEnter={() => setActiveWeekIdx(idx)}
                      onFocus={() => setActiveWeekIdx(idx)}
                      onClick={() => setActiveWeekIdx(idx)}
                    >
                      <span className="sh-jr__week-meta">
                        <strong>{act.label}</strong>
                        <span>
                          {act.detail} · {formatHours(act.hours)}
                        </span>
                      </span>
                      <span className="sh-jr__week-track" aria-hidden="true">
                        <span
                          className="sh-jr__week-fill"
                          style={{ width: barWidth }}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const editorialActivities = activities.map((a, idx) => ({
    ...a,
    chartColor: EDITORIAL_DONUT_COLORS[idx % EDITORIAL_DONUT_COLORS.length],
  }));
  const editorialSegments = buildSegments(
    editorialActivities.map((a) => ({ ...a, color: a.chartColor }))
  );
  const currentStep = steps[activeStep] || steps[0];
  const progressPct = steps.length > 1 ? (activeStep / (steps.length - 1)) * 100 : 100;

  return (
    <section
      id={id}
      className="su-jr-sec su-reveal is-visible"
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

        <div
          className="su-jr-stepper"
          onMouseEnter={() => setStepPaused(true)}
          onMouseLeave={() => setStepPaused(false)}
        >
          <div className="su-jr-rail" aria-hidden="true">
            <span className="su-jr-rail-fill" style={{ width: `${progressPct}%` }} />
          </div>

          <div className="su-jr-step-list" role="tablist" aria-label="Academic journey steps">
            {steps.map((step, i) => {
              const isActive = i === activeStep;
              const isDone = i < activeStep;
              return (
                <button
                  key={step.title}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`su-jr-step-btn${isActive ? ' is-active' : ''}${isDone ? ' is-done' : ''}`}
                  onClick={() => {
                    setActiveStep(i);
                    setStepNonce((n) => n + 1);
                  }}
                >
                  <span className="su-jr-circle" aria-hidden="true">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="su-jr-step-name">
                    <span className="ls-sr-only">Step {i + 1}: </span>
                    {step.title}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="su-jr-two">
          <article className="su-jr-active-card" role="tabpanel">
            <div key={activeStep} className="su-jr-active-fade">
              <span className="su-jr-active-kicker">
                Step {String(activeStep + 1).padStart(2, '0')}
              </span>
              <h3 className="su-jr-title">{currentStep?.title}</h3>
              <p className="su-jr-text">{currentStep?.description}</p>
            </div>
          </article>

          <div className="su-jr-panel">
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

            <div className="su-jr-week-copy">
              <span className="su-jr-panel-tag">Powered by LearnSpace</span>
              <h3 className="su-jr-panel-title">A typical week, around your job</h3>
              <ul className="su-jr-rows">
                {editorialActivities.map((a) => (
                  <li key={a.label} className="su-jr-row">
                    <span
                      className="su-jr-swatch"
                      style={{ background: a.chartColor }}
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
      </div>
    </section>
  );
}
