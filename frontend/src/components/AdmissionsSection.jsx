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
import { ADVISOR_SECTION } from '../data/degree';
import { TRENDING_COURSES } from '../data/trendingCourses';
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

function computeCountdown(targetIso) {
  const targetMs = new Date(targetIso).getTime();
  const diff = Math.max(0, targetMs - Date.now());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds };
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
  const isStitch = variant === 'stitch';
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [tickedStepIdx, setTickedStepIdx] = useState(0);
  const [activeFaqIdx, setActiveFaqIdx] = useState(0);
  const [faqTyping, setFaqTyping] = useState(false);
  const intakeDate = TRENDING_COURSES[0]?.startDate || '';
  const [countdown, setCountdown] = useState(() =>
    intakeDate ? computeCountdown(intakeDate) : null
  );
  const reducedMotion = useReducedMotion();
  const faqTypingTimerRef = useRef(null);
  const [revealedSteps, setRevealedSteps] = useState(() =>
    reducedMotion ? steps.map(() => true) : steps.map(() => false)
  );
  const [hybridVisible, setHybridVisible] = useState(reducedMotion);
  const [timelineVisible, setTimelineVisible] = useState(reducedMotion);

  const bannerRefs = useRef([]);
  const innerRefs = useRef([]);
  const hybridRef = useRef(null);
  const timelineRef = useRef(null);

  // Loop checklist ticks every ~7s across 4 steps in editorial Apply section
  useEffect(() => {
    if (!isEditorial || !show('steps')) return undefined;
    if (reducedMotion) {
      setTickedStepIdx(steps.length - 1);
      return undefined;
    }
    const interval = window.setInterval(() => {
      setTickedStepIdx((prev) => (prev + 1) % steps.length);
    }, 1750);
    return () => window.clearInterval(interval);
  }, [isEditorial, reducedMotion, steps.length]);

  // Live countdown to existing intake startDate when CTA is rendered
  useEffect(() => {
    if (!isEditorial || !show('cta') || !intakeDate) return undefined;
    setCountdown(computeCountdown(intakeDate));
    if (reducedMotion) return undefined;
    const timer = window.setInterval(() => {
      setCountdown(computeCountdown(intakeDate));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isEditorial, intakeDate, reducedMotion]);

  // Cleanup FAQ typing timer on unmount
  useEffect(() => () => window.clearTimeout(faqTypingTimerRef.current), []);

  const handleSelectFaq = (idx) => {
    if (idx === activeFaqIdx && !faqTyping) return;
    window.clearTimeout(faqTypingTimerRef.current);
    setActiveFaqIdx(idx);
    if (reducedMotion) {
      setFaqTyping(false);
      return;
    }
    setFaqTyping(true);
    faqTypingTimerRef.current = window.setTimeout(() => {
      setFaqTyping(false);
    }, 1100);
  };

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

  if (isStitch) {
    const stitchCardThemes = ['green', 'lavender', 'coral', 'navy'];
    return (
      <>
        {show('header') && show('steps') && (
          <section id="admissions" className="sh-apply" aria-labelledby={headingId}>
            <div className="sh-container">
              <div className="sh-sec-head sh-sec-head--split sh-apply__head">
                <div className="sh-sec-head__copy">
                  <MainHeading id={headingId} className="sh-sec-title">
                    {(() => {
                      const words = String(header.heading || '').trim().split(/\s+/);
                      const last = words.pop();
                      return (
                        <>
                          {words.join(' ')}{' '}
                          {last && <span className="sh-title-accent">{last}</span>}
                        </>
                      );
                    })()}
                  </MainHeading>
                  <p className="sh-sec-lead">{header.subtext}</p>
                </div>

                <Link className="sh-link-arrow" to="/admissions">
                  <span>Full admissions guide</span>
                  <span aria-hidden="true">→</span>
                </Link>
              </div>

              <div className="sh-folder-stack" role="list" aria-label="Four application steps">
                {steps.map((item, idx) => {
                  const themeKey = stitchCardThemes[idx % stitchCardThemes.length];
                  return (
                    <article
                      key={item.step}
                      role="listitem"
                      className={`sh-folder-card sh-folder-card--${themeKey}`}
                      style={{ '--folder-idx': idx }}
                    >
                      <div className="sh-folder-tab" aria-hidden="true">
                        <span className="sh-folder-tab__dot" />
                        <span>
                          STEP {item.step}
                          {item.tabTitle ? ` · ${item.tabTitle}` : ''}
                        </span>
                      </div>

                      <div className="sh-folder-grid">
                        <div className="sh-folder-copy">
                          <span className="sh-folder-pill">
                            <span className="sh-folder-pill__dot" aria-hidden="true" />
                            <span>
                              Step 0{item.step} · {item.title}
                            </span>
                          </span>

                          <h3>{item.title}</h3>
                          <p className="sh-folder-lead">{item.lead}</p>

                          <ul className="sh-folder-bullets">
                            {item.bullets.map((bullet) => (
                              <li key={bullet}>
                                <span className="sh-folder-check" aria-hidden="true">
                                  <TickSvg />
                                </span>
                                <span>{bullet}</span>
                              </li>
                            ))}
                          </ul>

                          <div className="sh-folder-tip">
                            <strong>Tip:</strong> {item.tip}
                          </div>
                        </div>

                      <div className="sh-folder-media">
                        <div className="sh-folder-preview">
                          <StepMockScreen type={item.screen} revealed />
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {show('faq') && (
        <section id="faq" className="sh-faq" aria-labelledby={`${id}-faq-heading`}>
          <div className="sh-container">
            <div className="sh-faq__grid">
              <div className="sh-faq__intro">
                <h2 id={`${id}-faq-heading`} className="sh-sec-title">
                  {(() => {
                    const words = String(faq.heading || '').trim().split(/\s+/);
                    const last = words.pop();
                    return (
                      <>
                        {words.join(' ')}{' '}
                        {last && <span className="sh-title-accent">{last}</span>}
                      </>
                    );
                  })()}
                </h2>
                <p className="sh-sec-lead">{ADVISOR_SECTION.subtitle}</p>

                <div className="sh-faq__actions">
                  <Link className="sh-btn sh-btn--primary" to="/contact">
                    <span>Ask an Advisor</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                  <Link className="sh-link-arrow" to="/faq">
                    <span>All FAQs</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                </div>

                {faq.note && <p className="sh-faq__note">{faq.note}</p>}
              </div>

              <div className="sh-faq__list">
                {faq.items.map((item, idx) => {
                  const isOpen = activeFaqIdx === idx;
                  return (
                    <details
                      key={item.question}
                      className={`sh-faq__item${isOpen ? ' is-open' : ''}`}
                      open={isOpen}
                    >
                      <summary
                        className="sh-faq__summary"
                        onClick={(e) => {
                          e.preventDefault();
                          setActiveFaqIdx((prev) => (prev === idx ? -1 : idx));
                        }}
                      >
                        <span>{item.question}</span>
                        <span className="sh-faq__chev" aria-hidden="true">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="m6 9 6 6 6-6" />
                          </svg>
                        </span>
                      </summary>
                      <div className="sh-faq__answer">
                        <p>{item.answer}</p>
                      </div>
                    </details>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {show('cta') && (
        <section id="cta" className="sh-cta" aria-labelledby={`${id}-cta-heading`}>
          <div className="sh-container">
            <div className="sh-cta__grid">
              <div className="sh-cta__inner">
                <h2 id={`${id}-cta-heading`} className="sh-cta__title">
                  {cta.heading}
                </h2>
                <p className="sh-cta__lead">{cta.text}</p>

                <div className="sh-cta__actions">
                  <Link className="sh-cta__primary" to={cta.primaryHref}>
                    <span>{cta.primaryLabel}</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                  <Link className="sh-cta__secondary" to={cta.secondaryHref}>
                    <span>{cta.secondaryLabel}</span>
                  </Link>
                </div>
              </div>

              <div className="sh-cta__media">
                <img
                  src="/images/cta-student.png"
                  alt="SkillsPath learner ready for her next academic opportunity"
                  className="sh-cta__photo"
                />
              </div>
            </div>
          </div>
        </section>
      )}
    </>
  );
}

  if (isEditorial) {
    const activeStep = steps[activeStepIdx] || steps[0];
    const activeFaq = faq.items[activeFaqIdx] || faq.items[0];

    return (
      <>
        {show('header') && show('steps') && (
          <section id="admissions" className="su-adm-sec" aria-labelledby={headingId}>
            <div className="su-wrap">
              <div className="su-sec-head">
                <div className="su-sec-head-copy">
                  <div className="su-eyebrow su-eyebrow--dark">{header.eyebrow}</div>
                  <MainHeading id={headingId} className="su-h2 su-h2--light">
                    {header.heading}
                  </MainHeading>
                  <p className="su-lead su-lead--light">{header.subtext}</p>
                </div>
                <Link className="su-link-arrow su-link-arrow--dark" to="/admissions">
                  <span>Full admissions guide</span>
                  <span className="su-arrow" aria-hidden="true">
                    →
                  </span>
                </Link>
              </div>

              <div className="su-adm-split">
                <div className="su-adm-checklist" role="tablist" aria-label="Four application steps">
                  {steps.map((item, idx) => {
                    const isChecked = idx <= tickedStepIdx;
                    const isSelected = idx === activeStepIdx;
                    return (
                      <button
                        key={item.step}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        aria-controls={`su-adm-panel-${item.step}`}
                        id={`su-adm-tab-${item.step}`}
                        className={`su-adm-check-row${isChecked ? ' is-checked' : ''}${isSelected ? ' is-selected' : ''}`}
                        onClick={() => {
                          setActiveStepIdx(idx);
                          setTickedStepIdx(idx);
                        }}
                      >
                        <span className="su-adm-circle" aria-hidden="true">
                          {isChecked ? <TickSvg /> : <span>{item.step}</span>}
                        </span>
                        <span className="su-adm-check-copy">
                          <span className="su-adm-check-head">
                            <span className="su-adm-step-title">{item.title}</span>
                            <span className="su-adm-step-badge">{item.tabTitle}</span>
                          </span>
                          <span className="su-adm-step-lead">{item.lead}</span>
                          {isSelected && (
                            <span className="su-adm-step-details">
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
                              <span className="su-adm-tip">
                                <strong>Tip:</strong> {item.tip}
                              </span>
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="su-adm-raised-card">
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

                  <h3 className="su-adm-card-heading">{header.heading}</h3>
                  <p className="su-adm-card-sub">{header.subtext}</p>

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

                  <Link to="/apply" className="su-btn su-btn--primary su-adm-apply-btn">
                    <span>Apply now</span>
                    <span className="su-arrow" aria-hidden="true">
                      →
                    </span>
                  </Link>
                </div>
              </div>
            </div>
          </section>
        )}

        {show('faq') && (
          <section id="faq" className="su-faq-sec" aria-labelledby={`${id}-faq-heading`}>
            <div className="su-wrap">
              <div className="su-sec-head">
                <div className="su-sec-head-copy">
                  <div className="su-eyebrow">Questions &amp; Answers</div>
                  <h2 id={`${id}-faq-heading`} className="su-h2">
                    {faq.heading}
                  </h2>
                </div>
              </div>

              <div className="su-faq-layout">
                <div className="su-faq-left">
                  <div className="su-faq-questions" role="tablist" aria-label="Frequently asked questions">
                    {faq.items.map((item, idx) => {
                      const isActive = idx === activeFaqIdx;
                      return (
                        <button
                          key={item.question}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          className={`su-faq-q-btn${isActive ? ' is-active' : ''}`}
                          onClick={() => handleSelectFaq(idx)}
                        >
                          <span>{item.question}</span>
                          <span className="su-arrow" aria-hidden="true">
                            →
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="su-faq-adviser-card">
                    <h3>{ADVISOR_SECTION.pill}</h3>
                    <p>{ADVISOR_SECTION.subtitle}</p>
                    <Link to="/contact" className="su-btn su-btn--primary su-faq-adviser-btn">
                      <span>{ADVISOR_SECTION.pill}</span>
                      <span className="su-arrow" aria-hidden="true">
                        →
                      </span>
                    </Link>
                  </div>
                </div>

                <div className="su-faq-chat" role="tabpanel" aria-live="polite">
                  {activeFaq && (
                    <div className="su-faq-thread">
                      <div className="su-faq-bubble su-faq-bubble--user">
                        {activeFaq.question}
                      </div>

                      {faqTyping ? (
                        <div className="su-faq-bubble su-faq-bubble--bot su-faq-typing" aria-label="Typing answer">
                          <i />
                          <i />
                          <i />
                        </div>
                      ) : (
                        <div className="su-faq-bubble su-faq-bubble--bot">
                          <p>{activeFaq.answer}</p>
                        </div>
                      )}
                    </div>
                  )}

                  <p className="su-faq-note">{faq.note}</p>
                </div>
              </div>
            </div>
          </section>
        )}

        {show('cta') && (
          <section id="cta" className="su-cta-sec" aria-labelledby={`${id}-cta-heading`}>
            <div className="su-wrap">
              <div className="su-cta-band">
                <div className="su-cta-copy">
                  <span className="su-cta-chip">
                    January 2027 intake (sample)
                  </span>
                  <h2 id={`${id}-cta-heading`} className="su-cta-title">
                    {cta.heading}
                  </h2>
                  <p className="su-cta-text">{cta.text}</p>
                  <div className="su-cta-actions">
                    <Link to={cta.primaryHref} className="su-btn su-btn--primary">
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

                {countdown && (
                  <div className="su-cta-countdown" aria-label={`Countdown to ${intakeDate}`}>
                    <div className="su-cta-box">
                      <strong>{String(countdown.days).padStart(2, '0')}</strong>
                      <span>days</span>
                    </div>
                    <div className="su-cta-box">
                      <strong>{String(countdown.hours).padStart(2, '0')}</strong>
                      <span>hours</span>
                    </div>
                    <div className="su-cta-box">
                      <strong>{String(countdown.minutes).padStart(2, '0')}</strong>
                      <span>minutes</span>
                    </div>
                    <div className="su-cta-box">
                      <strong>{String(countdown.seconds).padStart(2, '0')}</strong>
                      <span>seconds</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}
      </>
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
