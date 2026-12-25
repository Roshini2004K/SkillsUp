import { useEffect, useState } from 'react';
import { ABOUT_CONTENT } from '../../data/about';
import { JOURNEY_STEPS, WEEKLY_ACTIVITIES, WEEKLY_TOTAL } from '../../data/journey';
import { FIELD_META } from '../../data/programs';
import { PROGRAM_STATS } from '../../data/stats';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { ArrowRightIcon } from '../programs/Icons';

const CYCLE_MS = 5500;

const learnersStat = PROGRAM_STATS.find((item) => item.id === 'learners');
const countriesStat = PROGRAM_STATS.find((item) => item.id === 'countries');

const PATHWAYS = [
  {
    id: 'flexible',
    num: '01',
    tone: 'primary',
    eyebrow: 'Pathway 01 · Undergraduate Degrees',
    title: "Bachelor's Degree Programmes",
    summary:
      'Build foundational academic depth across business, computer science, commerce, healthcare, media, and engineering.',
    stageTitle: 'Explore Published Qualification Pathways',
    stageDesc: 'Compare duration, curriculum, eligibility, and fees across published undergraduate university programmes.',
  },
  {
    id: 'leadership',
    num: '02',
    tone: 'primary',
    eyebrow: 'Pathway 02 · Postgraduate Degrees',
    title: "Master's Degrees & MBA",
    summary:
      'Advance into specialist postgraduate study across AI & data science, management, finance, engineering, education, and law.',
    stageTitle: 'Explore Postgraduate University Degrees',
    stageDesc: 'Review semester-wise curriculum and university admission criteria before submitting your application.',
  },
  {
    id: 'applied',
    num: '03',
    tone: 'coral',
    eyebrow: 'Pathway 03 · Specialist Diplomas',
    title: 'Diplomas & PG Diplomas',
    summary:
      'Complete focused 9-to-12-month diploma tracks in analytics, financial management, UX/UI design, public health, and compliance.',
    stageTitle: 'Focused Academic & Career Specialisation',
    stageDesc: 'Compare specialist diploma offerings across partner institutions and review full-payment or EMI options.',
  },
  {
    id: 'network',
    num: '04',
    tone: 'orange',
    eyebrow: 'Pathway 04 · Certificates & Short Courses',
    title: 'Professional Certificates & Short Courses',
    summary:
      'Develop targeted skills through 3-to-6-month programmes in generative AI, project leadership, EdTech, and growth analytics.',
    stageTitle: 'Targeted Skill-Building Programmes',
    stageDesc: 'Check eligibility, duration, and published fees for short-term and certificate programmes.',
  },
];

function PathwayIcon({ id }) {
  const props = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.85',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
  };

  switch (id) {
    case 'flexible':
      return (
        <svg {...props}>
          <rect x="3.5" y="5" width="17" height="11" rx="2" />
          <path d="M2 19h20" />
        </svg>
      );
    case 'leadership':
      return (
        <svg {...props}>
          <path d="M3 17l6-6 4 4 8-8" />
          <path d="M16 7h5v5" />
        </svg>
      );
    case 'applied':
      return (
        <svg {...props}>
          <path d="M16 3l4 4-4 4" />
          <path d="M20 7H8a4 4 0 0 0-4 4v1" />
          <path d="M8 21l-4-4 4-4" />
          <path d="M4 17h12a4 4 0 0 0 4-4v-1" />
        </svg>
      );
    case 'network':
    default:
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="M3.5 9.5h17M3.5 14.5h17" />
          <path d="M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18" />
        </svg>
      );
  }
}

export default function AmbitionsShowcase() {
  const reducedMotion = useReducedMotion();
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [cycleKey, setCycleKey] = useState(0);

  useEffect(() => {
    if (reducedMotion || paused) return undefined;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % PATHWAYS.length);
      setCycleKey((n) => n + 1);
    }, CYCLE_MS);
    return () => window.clearInterval(timer);
  }, [reducedMotion, paused, activeIdx]);

  const selectPathway = (idx) => {
    setActiveIdx(idx);
    setCycleKey((n) => n + 1);
  };

  const current = PATHWAYS[activeIdx] || PATHWAYS[0];

  return (
    <section
      id="ambitions-showcase"
      className="sh-amb"
      aria-labelledby="sh-amb-title"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setPaused(false);
        }
      }}
    >
      <div className="sh-container">
        <div className="sh-sec-head sh-sec-head--split">
          <div className="sh-sec-head__copy">
            <h2 id="sh-amb-title" className="sh-sec-title">
              Explore Your <span className="sh-title-accent">Learning Pathways</span>
            </h2>
            <p className="sh-sec-lead">
              Your learning journey should reflect where you want to go.
            </p>
          </div>

          <span className="sh-amb__pill">
            <span className="sh-amb__pill-dot" aria-hidden="true" />
            Interactive Career Pathways
          </span>
        </div>

        <div className="sh-amb__grid">
          <div className="sh-amb__tabs" role="tablist" aria-label="Career pathways">
            {PATHWAYS.map((pathway, idx) => {
              const isSelected = idx === activeIdx;
              return (
                <button
                  key={pathway.id}
                  type="button"
                  role="tab"
                  id={`sh-amb-tab-${pathway.id}`}
                  aria-selected={isSelected}
                  aria-controls={`sh-amb-panel-${pathway.id}`}
                  className={`sh-amb__tab is-tone-${pathway.tone}${isSelected ? ' is-active' : ''}`}
                  onClick={() => selectPathway(idx)}
                >
                  <span className="sh-amb__tab-icon" aria-hidden="true">
                    <PathwayIcon id={pathway.id} />
                  </span>

                  <span className="sh-amb__tab-copy">
                    <span className="sh-amb__tab-top">
                      <span className="sh-amb__tab-title">{pathway.title}</span>
                      <span className="sh-amb__tab-num">{pathway.num}</span>
                    </span>
                    <span className="sh-amb__tab-desc">{pathway.summary}</span>
                  </span>

                  {isSelected && !reducedMotion && (
                    <span
                      key={`${activeIdx}-${cycleKey}`}
                      className={`sh-amb__bar${paused ? ' is-paused' : ''}`}
                      style={{ animationDuration: `${CYCLE_MS}ms` }}
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="sh-amb__stage">
            <div className="sh-amb__stage-head">
              <div className="sh-amb__stage-eyebrow">
                <span className="sh-amb__stage-dot" aria-hidden="true" />
                <span>{current.eyebrow}</span>
              </div>

              <div className="sh-amb__dots" aria-hidden="true">
                {PATHWAYS.map((pathway, idx) => (
                  <button
                    key={pathway.id}
                    type="button"
                    tabIndex={-1}
                    className={`sh-amb__dot${idx === activeIdx ? ' is-active' : ''}`}
                    onClick={() => selectPathway(idx)}
                  />
                ))}
              </div>
            </div>

            <div
              id={`sh-amb-panel-${current.id}`}
              role="tabpanel"
              aria-labelledby={`sh-amb-tab-${current.id}`}
              key={current.id}
              className="sh-amb__panel"
            >
              <div className="sh-amb__panel-copy">
                <h3>{current.stageTitle}</h3>
                <p>{current.stageDesc}</p>
              </div>

              {current.id === 'flexible' && (
                <div className="sh-amb__stat-grid">
                  {WEEKLY_ACTIVITIES.slice(0, 2).map((item) => (
                    <div key={item.label} className="sh-amb__tile">
                      <span className="sh-amb__tile-kicker">{item.label}</span>
                      <strong>
                        {item.detail} · {item.hours} hrs
                      </strong>
                      <p>Available live and on-demand inside LearnSpace</p>
                    </div>
                  ))}
                </div>
              )}

              {current.id === 'leadership' && (
                <div className="sh-amb__bars">
                  <div className="sh-amb__bar-item">
                    <div className="sh-amb__bar-meta">
                      <span>Foundations &amp; Functional Core</span>
                      <span>Year 1</span>
                    </div>
                    <div className="sh-amb__track">
                      <span className="sh-amb__track-fill is-two-thirds" />
                    </div>
                  </div>
                  <div className="sh-amb__bar-item">
                    <div className="sh-amb__bar-meta">
                      <span>Electives &amp; Industry Capstone Defence</span>
                      <span>Year 2</span>
                    </div>
                    <div className="sh-amb__track">
                      <span className="sh-amb__track-fill is-full" />
                    </div>
                  </div>
                </div>
              )}

              {current.id === 'applied' && (
                <div className="sh-amb__mini-grid">
                  <div className="sh-amb__tile">
                    <span className="sh-amb__tile-kicker is-coral">Management</span>
                    <strong>Strategy Case</strong>
                    <p>{FIELD_META.Management.jobs[1]}</p>
                  </div>
                  <div className="sh-amb__tile">
                    <span className="sh-amb__tile-kicker">Analytics &amp; AI</span>
                    <strong>Predictive ML</strong>
                    <p>{FIELD_META['Analytics & AI'].jobs[2]}</p>
                  </div>
                  <div className="sh-amb__tile">
                    <span className="sh-amb__tile-kicker is-orange">Technology</span>
                    <strong>Cloud &amp; CI/CD</strong>
                    <p>{JOURNEY_STEPS[2].title} capstones</p>
                  </div>
                </div>
              )}

              {current.id === 'network' && (
                <div className="sh-amb__stat-grid">
                  <div className="sh-amb__tile">
                    <span className="sh-amb__tile-kicker">Sample Indicator</span>
                    <strong>
                      {Number(learnersStat?.target || 12000).toLocaleString('en-US')}+ Learners
                    </strong>
                    <p>{learnersStat?.note || 'Across MBA & PG tracks (sample)'}</p>
                  </div>
                  <div className="sh-amb__tile">
                    <span className="sh-amb__tile-kicker is-orange">Weekly Cadence</span>
                    <strong>
                      {WEEKLY_ACTIVITIES[2].label} + {WEEKLY_ACTIVITIES[3].label}
                    </strong>
                    <p>Dedicated cohort syncs and advisor office hours</p>
                  </div>
                </div>
              )}
            </div>

            <div className="sh-amb__stage-foot">
              <span>Select any pathway to preview how SkillsPath supports your goal</span>
              <a className="sh-amb__cta" href="#programs">
                <span>Explore Matching Programmes</span>
                <ArrowRightIcon />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
