import { Link } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import {
  ADMISSIONS_CTA,
  ADMISSIONS_FAQ,
  ADMISSIONS_HEADER,
  ADMISSIONS_STEPS,
  ADMISSIONS_TIMELINE,
  BEFORE_YOU_APPLY_CARDS,
  HYBRID_SECTION,
} from '../data/admissionsData';
import { useReducedMotion } from '../hooks/useReducedMotion';
import AnimatedButton from './admissions/AnimatedButton';
import StepMockScreen from './admissions/StepMockScreen';
import '../styles/admissions.css';

const ICON_PROPS = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: '1.9',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': 'true',
};

function BeforeApplyIcon({ name }) {
  switch (name) {
    case 'eligibility':
      return (
        <svg {...ICON_PROPS}>
          <path d="M2.5 9.5L12 5l9.5 4.5L12 14 2.5 9.5z" />
          <path d="M6.5 11.7v4.6c0 1.5 2.5 2.9 5.5 2.9s5.5-1.4 5.5-2.9v-4.6" />
          <path d="M21 10v5.5" />
        </svg>
      );
    case 'documents':
      return (
        <svg {...ICON_PROPS}>
          <path d="M14 3.5H7.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8.5L14 3.5z" />
          <path d="M14 3.5v5h4.5" />
          <path d="M9.2 14.2l2 2 3.8-4.2" />
        </svg>
      );
    case 'international':
    default:
      return (
        <svg {...ICON_PROPS}>
          <circle cx="12" cy="12" r="9" />
          <path d="M3.5 9.5h17M3.5 14.5h17" />
          <path d="M12 3a13.5 13.5 0 0 1 0 18M12 3a13.5 13.5 0 0 0 0 18" />
        </svg>
      );
  }
}

function TickSvg() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3.5 8.3l3 3 6-6.3" />
    </svg>
  );
}

export default function AdmissionsSection({
  id = 'admissions',
  navHeight,
  headingTag = 'h2',
  visibleSections = ['header', 'steps', 'hybrid', 'timeline', 'before', 'faq', 'cta'],
  header = ADMISSIONS_HEADER,
  steps = ADMISSIONS_STEPS,
  hybrid = HYBRID_SECTION,
  timeline = ADMISSIONS_TIMELINE,
  beforeApply = BEFORE_YOU_APPLY_CARDS,
  faq = ADMISSIONS_FAQ,
  cta = ADMISSIONS_CTA,
  variant = 'default',
}) {
  const show = (key) => visibleSections.includes(key);
  const isEditorial = variant === 'editorial';
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const reducedMotion = useReducedMotion();
  const [revealedSteps, setRevealedSteps] = useState(() =>
    reducedMotion ? steps.map(() => true) : steps.map(() => false)
  );
  const [hybridVisible, setHybridVisible] = useState(reducedMotion);
  const [timelineVisible, setTimelineVisible] = useState(reducedMotion);

  const bannerRefs = useRef([]);
  const innerRefs = useRef([]);
  const hybridRef = useRef(null);
  const timelineRef = useRef(null);

  // Sync reducedMotion immediately if preference toggles
  useEffect(() => {
    if (reducedMotion) {
      setRevealedSteps(steps.map(() => true));
      setHybridVisible(true);
      setTimelineVisible(true);
    }
  }, [reducedMotion, steps]);

  // Reveal mock screens once each banner enters the viewport
  useEffect(() => {
    if (reducedMotion || typeof IntersectionObserver === 'undefined') {
      setRevealedSteps(steps.map(() => true));
      return undefined;
    }

    const observers = bannerRefs.current.slice(0, steps.length).map((el, idx) => {
      if (!el) return null;
      const obs = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting) {
            setRevealedSteps((prev) => {
              if (prev[idx]) return prev;
              const next = [...prev];
              next[idx] = true;
              return next;
            });
            obs.disconnect();
          }
        },
        { threshold: 0.16 }
      );
      obs.observe(el);
      return obs;
    });

    return () => {
      observers.forEach((o) => o?.disconnect());
    };
  }, [reducedMotion, steps.length]);

  // Observe Hybrid mix bar & Admission timeline (run once)
  useEffect(() => {
    if (reducedMotion || typeof IntersectionObserver === 'undefined') {
      setHybridVisible(true);
      setTimelineVisible(true);
      return undefined;
    }

    const cleanups = [];

    if (hybridRef.current) {
      const obs = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting) {
            setHybridVisible(true);
            obs.disconnect();
          }
        },
        { threshold: 0.18 }
      );
      obs.observe(hybridRef.current);
      cleanups.push(() => obs.disconnect());
    }

    if (timelineRef.current) {
      const obs = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting) {
            setTimelineVisible(true);
            obs.disconnect();
          }
        },
        { threshold: 0.2 }
      );
      obs.observe(timelineRef.current);
      cleanups.push(() => obs.disconnect());
    }

    return () => cleanups.forEach((fn) => fn());
  }, [reducedMotion]);

  // rAF scroll handler: keep covered banners vibrant with only subtle depth cue (brightness 1 -> 0.96)
  useEffect(() => {
    const banners = bannerRefs.current.slice(0, steps.length);
    const inners = innerRefs.current.slice(0, steps.length);

    if (reducedMotion) {
      inners.forEach((el) => {
        if (!el) return;
        el.style.setProperty('--stack-bright', '1');
      });
      return undefined;
    }

    let rafId = null;

    const updateStack = () => {
      rafId = null;
      const offsetStep = window.innerWidth <= 900 ? 40 : 50;

      for (let i = 0; i < banners.length; i += 1) {
        const inner = inners[i];
        if (!inner) continue;

        if (i === banners.length - 1 || !banners[i + 1]) {
          inner.style.setProperty('--stack-bright', '1');
          continue;
        }

        const currRect = banners[i].getBoundingClientRect();
        const nextRect = banners[i + 1].getBoundingClientRect();
        const travel = Math.max(1, currRect.height - offsetStep);
        const overlap = currRect.bottom - nextRect.top;
        const progress = Math.max(0, Math.min(1, overlap / travel));

        const brightness = 1 - progress * 0.04;
        inner.style.setProperty('--stack-bright', brightness.toFixed(4));
      }
    };

    const schedule = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateStack);
    };

    updateStack();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [reducedMotion, steps.length]);

  const MainHeading = headingTag === 'h1' ? 'h1' : 'h2';
  const headingId = `${id}-heading`;

  if (isEditorial) {
    const activeStep = steps[activeStepIdx] || steps[0];

    return (
      <div id={id}>
        {show('header') && show('steps') && (
          <section className="su-adm-sec" aria-labelledby={headingId}>
            <div className="su-wrap">
              <div className="su-sec-head">
                <div className="su-sec-head-copy">
                  <div className="su-eyebrow">{header.eyebrow}</div>
                  <MainHeading id={headingId} className="su-h2">
                    {header.heading}
                  </MainHeading>
                  <p className="su-lead">{header.subtext}</p>
                  <div className="su-adm-badges" role="list" aria-label="Admissions highlights">
                    {header.badges.map((badge) => (
                      <span
                        key={badge.label}
                        role="listitem"
                        className={`su-adm-badge${badge.tone === 'open' ? ' su-adm-badge--open' : ''}`}
                      >
                        {badge.tone === 'open' && (
                          <span className="su-adm-badge-dot" aria-hidden="true" />
                        )}
                        {badge.label}
                      </span>
                    ))}
                  </div>
                </div>
                <Link className="su-link-arrow" to="/admissions">
                  <span>Full admissions guide</span>
                  <span className="su-arrow" aria-hidden="true">
                    →
                  </span>
                </Link>
              </div>

              <div className="su-adm-progress-track" aria-hidden="true">
                <span
                  className="su-adm-progress-fill"
                  style={{ width: `${((activeStepIdx + 1) / steps.length) * 100}%` }}
                />
              </div>

              <div className="su-adm-split">
                <div className="su-adm-tabs" role="tablist" aria-label="Four application steps">
                  {steps.map((item, idx) => {
                    const isActive = idx === activeStepIdx;
                    return (
                      <button
                        key={item.step}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-controls={`su-adm-panel-${item.step}`}
                        id={`su-adm-tab-${item.step}`}
                        className={`su-adm-step-btn${isActive ? ' is-active' : ''}`}
                        onClick={() => setActiveStepIdx(idx)}
                      >
                        <div className="su-adm-step-top">
                          <span className="su-adm-step-num">0{item.step}</span>
                          <span className="su-adm-step-title">{item.title}</span>
                          <span className="su-adm-step-badge">{item.tabTitle}</span>
                        </div>
                        <p className="su-adm-step-lead">{item.lead}</p>
                        {isActive && (
                          <div className="su-adm-step-details">
                            <ul className="su-adm-bullets">
                              {item.bullets.map((bullet) => (
                                <li key={bullet}>
                                  <span className="su-adm-tick" aria-hidden="true">
                                    <TickSvg />
                                  </span>
                                  <span>{bullet}</span>
                                </li>
                              ))}
                            </ul>
                            <div className="su-adm-tip">
                              <strong>Tip:</strong> {item.tip}
                            </div>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {activeStep && (
                  <div
                    id={`su-adm-panel-${activeStep.step}`}
                    role="tabpanel"
                    aria-labelledby={`su-adm-tab-${activeStep.step}`}
                    className="su-adm-preview-panel"
                  >
                    <div className="su-adm-preview-head">
                      <span>
                        Step 0{activeStep.step} · {activeStep.tabTitle}
                      </span>
                      <span>Interactive Preview</span>
                    </div>
                    <StepMockScreen type={activeStep.screen} revealed />
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {show('faq') && (
          <section id="faq" className="su-faq-sec" aria-labelledby={`${id}-faq-heading`}>
            <div className="su-wrap">
              <div className="su-faq-layout">
                <div>
                  <div className="su-eyebrow">Questions &amp; Answers</div>
                  <h2 id={`${id}-faq-heading`} className="su-h2">
                    {faq.heading}
                  </h2>
                  <p className="su-faq-note">{faq.note}</p>
                </div>

                <div className="su-faq-list">
                  {faq.items.map((item) => (
                    <details key={item.question} className="su-faq-item">
                      <summary className="su-faq-q">
                        <span>{item.question}</span>
                        <span className="su-faq-plus" aria-hidden="true">
                          +
                        </span>
                      </summary>
                      <div className="su-faq-a">
                        <p>{item.answer}</p>
                      </div>
                    </details>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {show('cta') && (
          <section className="su-cta-sec" aria-labelledby={`${id}-cta-heading`}>
            <div className="su-wrap">
              <div className="su-cta-band">
                <div>
                  <h2 id={`${id}-cta-heading`} className="su-cta-title">
                    {cta.heading}
                  </h2>
                  <p className="su-cta-text">{cta.text}</p>
                </div>
                <div className="su-cta-actions">
                  <Link to={cta.primaryHref} className="su-btn su-btn--light">
                    <span>{cta.primaryLabel}</span>
                    <span className="su-arrow" aria-hidden="true">
                      →
                    </span>
                  </Link>
                  <Link to={cta.secondaryHref} className="su-btn su-btn--ghost-light">
                    <span>{cta.secondaryLabel}</span>
                    <span className="su-arrow" aria-hidden="true">
                      →
                    </span>
                  </Link>
                </div>
              </div>
            </div>
          </section>
        )}
      </div>
    );
  }

  return (
    <div
      id={id}
      className="adm-root"
      style={navHeight !== undefined ? { '--nav': navHeight } : undefined}
    >
      {/* SECTION 1: HEADER */}
      {show('header') && (
      <section className="adm-block adm-header-sec" aria-labelledby={headingId}>
        <div className="adm-wrap">
          <div className="adm-label">{header.eyebrow}</div>
          <MainHeading id={headingId} className="adm-h1">
            {header.heading}
          </MainHeading>
          <p className="adm-sub">{header.subtext}</p>

          <div className="adm-badges" role="list" aria-label="Admissions highlights">
            {header.badges.map((badge) => (
              <span
                key={badge.label}
                role="listitem"
                className={`adm-badge${badge.tone === 'open' ? ' adm-badge--open' : ''}`}
              >
                {badge.tone === 'open' && <span className="adm-pulse-dot" aria-hidden="true" />}
                {badge.label}
              </span>
            ))}
          </div>
        </div>
      </section>
      )}

      {/* SECTION 2: STACKING STEP BANNERS */}
      {show('steps') && (
      <section className="adm-block adm-stack-sec" aria-label="Four application steps">
        <div className="adm-wrap">
          <div className="adm-stack">
            {steps.map((item, idx) => (
              <article
                key={item.step}
                ref={(el) => {
                  bannerRefs.current[idx] = el;
                }}
                className={`adm-banner${item.theme.dark ? ' is-dark' : ''}`}
                style={{ '--i': idx }}
              >
                <div
                  ref={(el) => {
                    innerRefs.current[idx] = el;
                  }}
                  className="adm-banner-inner"
                  style={{
                    '--b-bg': item.theme.bg,
                    '--b-tab-bg': item.theme.tabBg || item.theme.bg,
                    '--b-ink': item.theme.ink,
                    '--b-accent': item.theme.accent,
                    '--b-pill-bg': item.theme.pillBg,
                    '--b-tip-bg': item.theme.tipBg,
                    '--b-tip-border': item.theme.tipBorder,
                    '--b-tip-ink': item.theme.tipInk,
                    '--b-track': item.theme.trackBg,
                  }}
                >
                  <div className="adm-folder-tab" aria-hidden="true">
                    <span className="adm-folder-dot" />
                    <span className="adm-folder-label">
                      STEP {item.step}
                      {item.tabTitle && (
                        <span className="adm-tab-sub"> · {item.tabTitle}</span>
                      )}
                    </span>
                  </div>

                  <div className="adm-banner-bgwrap" aria-hidden="true">
                    <span className="adm-banner-bgnum">0{item.step}</span>
                  </div>

                  <div className="adm-banner-copy">
                    <span className="adm-step-pill">STEP {item.step}</span>
                    <h3 className="adm-banner-title">{item.title}</h3>
                    <p className="adm-banner-lead">{item.lead}</p>

                    <ul className="adm-banner-bullets">
                      {item.bullets.map((bullet) => (
                        <li key={bullet}>
                          <span className="adm-tick" aria-hidden="true">
                            <TickSvg />
                          </span>
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="adm-tip">
                      <strong>Tip:</strong> {item.tip}
                    </div>

                    <div
                      className="adm-step-bars"
                      aria-label={`Step ${item.step} of ${steps.length}`}
                    >
                      {steps.map((s) => (
                        <span
                          key={s.step}
                          className={`adm-step-bar${s.step <= item.step ? ' is-filled' : ''}`}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="adm-banner-media">
                    <StepMockScreen type={item.screen} revealed={Boolean(revealedSteps[idx])} />
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
      )}

      {/* SECTION 3: HOW HYBRID LEARNING WORKS */}
      {show('hybrid') && (
      <section
        ref={hybridRef}
        className={`adm-block adm-hybrid-sec${hybridVisible ? ' is-visible' : ''}`}
        aria-labelledby={`${id}-hybrid-heading`}
      >
        <div className="adm-wrap">
          <div className="adm-sec-head">
            <h2 id={`${id}-hybrid-heading`} className="adm-h2">
              {hybrid.heading}
            </h2>
            <p className="adm-sec-sub">{hybrid.subtext}</p>
          </div>

          <div className="adm-hybrid-grid">
            {hybrid.cards.map((card, idx) => (
              <article key={card.badge} className={`adm-hybrid-card adm-hybrid-card--${card.tone}`}>
                <span className="adm-hybrid-pill">{card.badge}</span>
                <h3 className="adm-hybrid-title">{card.title}</h3>
                <ul className="adm-hybrid-list">
                  {card.bullets.map((b) => (
                    <li key={b}>
                      <span className="adm-hybrid-tick" aria-hidden="true">
                        <TickSvg />
                      </span>
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
                {idx === 0 && (
                  <span className="adm-hybrid-plus" aria-hidden="true">
                    +
                  </span>
                )}
              </article>
            ))}
          </div>

          <div className="adm-mix">
            <div className="adm-mix-labels">
              <span>
                <i className="adm-mix-swatch adm-mix-swatch--online" aria-hidden="true" />
                {hybrid.mix.onlineLabel} ({hybrid.mix.onlinePercent}%)
              </span>
              <span>
                <i className="adm-mix-swatch adm-mix-swatch--campus" aria-hidden="true" />
                {hybrid.mix.campusLabel} ({hybrid.mix.campusPercent}%)
              </span>
            </div>
            <div
              className="adm-mix-bar"
              role="img"
              aria-label={`${hybrid.mix.onlinePercent}% ${hybrid.mix.onlineLabel} and ${hybrid.mix.campusPercent}% ${hybrid.mix.campusLabel}`}
              style={{
                '--online-pct': `${hybrid.mix.onlinePercent}%`,
                '--campus-pct': `${hybrid.mix.campusPercent}%`,
              }}
            >
              <span className="adm-mix-seg adm-mix-seg--online">
                <span>{hybrid.mix.onlinePercent}%</span>
              </span>
              <span className="adm-mix-seg adm-mix-seg--campus">
                <span>{hybrid.mix.campusPercent}%</span>
              </span>
            </div>
            <p className="adm-mix-note">{hybrid.mix.note}</p>
          </div>
        </div>
      </section>
      )}

      {/* SECTION 4: ADMISSION TIMELINE (FULL-WIDTH BLACK) */}
      {show('timeline') && (
      <section
        ref={timelineRef}
        className={`adm-block adm-timeline-sec${timelineVisible ? ' is-visible' : ''}`}
        aria-labelledby={`${id}-timeline-heading`}
      >
        <div className="adm-wrap">
          <div className="adm-sec-head adm-sec-head--dark">
            <h2 id={`${id}-timeline-heading`} className="adm-h2">
              {timeline.heading}
            </h2>
            <p className="adm-sec-sub">{timeline.subtext}</p>
          </div>

          <div className="adm-timeline">
            <div className="adm-tl-track" aria-hidden="true">
              <span className="adm-tl-fill" />
            </div>

            <ol className="adm-tl-list">
              {timeline.milestones.map((m, idx) => (
                <li
                  key={m.title}
                  className="adm-tl-item"
                  style={{ '--tl-delay': `${250 + idx * 450}ms` }}
                >
                  <span className="adm-tl-node" aria-hidden="true" />
                  <div className="adm-tl-copy">
                    <h3>{m.title}</h3>
                    <p>{m.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>
      )}

      {/* SECTION 5: BEFORE YOU APPLY */}
      {show('before') && (
      <section className="adm-block adm-before-sec" aria-labelledby={`${id}-before-heading`}>
        <div className="adm-wrap">
          <div className="adm-sec-head">
            <h2 id={`${id}-before-heading`} className="adm-h2">
              Before you apply
            </h2>
          </div>

          <div className="adm-before-grid">
            {beforeApply.map((card) => (
              <article key={card.title} className="adm-before-card" tabIndex={0}>
                <div className="adm-before-icon" aria-hidden="true">
                  <BeforeApplyIcon name={card.icon} />
                </div>
                <h3 className="adm-before-title">{card.title}</h3>
                <ul className="adm-before-list">
                  {card.items.map((item) => (
                    <li key={item}>
                      <span className="adm-black-tick" aria-hidden="true">
                        <TickSvg />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>
      )}

      {/* SECTION 6: COMMON QUESTIONS */}
      {show('faq') && (
      <section
        id="faq"
        className="adm-block adm-faq-sec"
        aria-labelledby={`${id}-faq-heading`}
      >
        <div className="adm-wrap">
          <div className="adm-sec-head">
            <h2 id={`${id}-faq-heading`} className="adm-h2">
              {faq.heading}
            </h2>
          </div>

          <div className="adm-faq-list">
            {faq.items.map((item) => (
              <details key={item.question} className="adm-faq-item">
                <summary className="adm-faq-q">
                  <span>{item.question}</span>
                  <span className="adm-faq-plus" aria-hidden="true">
                    +
                  </span>
                </summary>
                <div className="adm-faq-a">
                  <p>{item.answer}</p>
                </div>
              </details>
            ))}
          </div>

          <p className="adm-faq-note">{faq.note}</p>
        </div>
      </section>
      )}

      {/* SECTION 7: READY TO BEGIN CTA BANNER */}
      {show('cta') && (
      <section className="adm-block adm-cta-sec" aria-labelledby={`${id}-cta-heading`}>
        <div className="adm-wrap">
          <div className="adm-cta-banner">
            <span className="adm-cta-shine" aria-hidden="true" />
            <div className="adm-cta-copy">
              <h2 id={`${id}-cta-heading`} className="adm-cta-heading">
                {cta.heading}
              </h2>
              <p className="adm-cta-text">{cta.text}</p>
            </div>
            <div className="adm-cta-actions">
              <AnimatedButton href={cta.primaryHref} variant="black">
                {cta.primaryLabel}
              </AnimatedButton>
              <AnimatedButton href={cta.secondaryHref} variant="white">
                {cta.secondaryLabel}
              </AnimatedButton>
            </div>
          </div>
        </div>
      </section>
      )}
    </div>
  );
}
