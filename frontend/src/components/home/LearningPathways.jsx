import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PATHWAY_HEADER,
  PATHWAY_TABS,
  formatDurationMonths,
  formatInrFee,
} from '../../data/learningPathways';
import { usePublishedCourses } from '../../services/domainServices';
import './LearningPathways.css';

const PREVIEW_LIMIT = 3;
const COUNT_DURATION_MS = 1000;

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event) => setReduced(event.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

function useCountUp(targetValue, triggerKey, reducedMotion) {
  const [displayValue, setDisplayValue] = useState(targetValue);

  useEffect(() => {
    if (reducedMotion) {
      setDisplayValue(targetValue);
      return undefined;
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / COUNT_DURATION_MS, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(targetValue * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    setDisplayValue(0);
    rafId = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(rafId);
  }, [targetValue, triggerKey, reducedMotion]);

  return displayValue;
}

export default function LearningPathways({
  tabs = PATHWAY_TABS,
  programmes = null,
  header = PATHWAY_HEADER,
}) {
  const { courses } = usePublishedCourses();
  const [activeIndex, setActiveIndex] = useState(0);
  const [pillStyle, setPillStyle] = useState({ x: 0, y: 0, width: 0, height: 0, ready: false });
  const tablistRef = useRef(null);
  const tabRefs = useRef([]);
  const reducedMotion = usePrefersReducedMotion();

  const activeTab = tabs[activeIndex] || tabs[0];

  const matchingProgrammes = useMemo(() => {
    const source = Array.isArray(programmes) && programmes.length > 0 ? programmes : courses;
    return source
      .filter((item) => {
        if (activeTab.id === 'bachelors') {
          return item.programmeLevel === 'UG' || item.qualification === "Bachelor's";
        }
        if (activeTab.id === 'masters-mba') {
          return (
            (item.programmeLevel === 'PG' && item.programme !== 'PG Diploma') ||
            item.qualification === 'MBA'
          );
        }
        if (activeTab.id === 'diplomas') {
          return (
            item.programmeLevel === 'Diploma' ||
            item.programme === 'PG Diploma' ||
            item.qualification === 'PG Diploma'
          );
        }
        return item.programmeLevel === 'Certificate' || item.qualification === 'Certificate';
      })
      .map((item) => ({
        ...item,
        studyArea: item.studyArea || item.academicStream || item.field || 'General',
        fee: item.fee ?? item.feeInr ?? 0,
      }));
  }, [activeTab.id, courses, programmes]);

  const previewProgrammes = useMemo(
    () => matchingProgrammes.slice(0, PREVIEW_LIMIT),
    [matchingProgrammes]
  );

  const remainingCount = Math.max(0, matchingProgrammes.length - previewProgrammes.length);
  const animatedLearners = useCountUp(activeTab.learnersCount, activeTab.id, reducedMotion);

  const measurePill = useCallback(() => {
    const activeEl = tabRefs.current[activeIndex];
    if (!activeEl) return;
    setPillStyle({
      x: activeEl.offsetLeft,
      y: activeEl.offsetTop,
      width: activeEl.offsetWidth,
      height: activeEl.offsetHeight,
      ready: true,
    });
  }, [activeIndex]);

  useEffect(() => {
    measurePill();
  }, [measurePill]);

  useEffect(() => {
    const listEl = tablistRef.current;
    if (!listEl || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(() => measurePill());
    observer.observe(listEl);
    return () => observer.disconnect();
  }, [measurePill]);

  const selectTab = useCallback(
    (nextIndex, shouldFocus = false) => {
      const bounded = ((nextIndex % tabs.length) + tabs.length) % tabs.length;
      setActiveIndex(bounded);
      if (shouldFocus) {
        requestAnimationFrame(() => {
          tabRefs.current[bounded]?.focus();
        });
      }
    },
    [tabs.length]
  );

  const handleTabKeyDown = (event, index) => {
    switch (event.key) {
      case 'ArrowRight':
        event.preventDefault();
        selectTab(index + 1, true);
        break;
      case 'ArrowLeft':
        event.preventDefault();
        selectTab(index - 1, true);
        break;
      case 'Home':
        event.preventDefault();
        selectTab(0, true);
        break;
      case 'End':
        event.preventDefault();
        selectTab(tabs.length - 1, true);
        break;
      default:
        break;
    }
  };

  return (
    <section
      className="pw-outer"
      id="learning-pathways"
      aria-labelledby="pw-section-title"
    >
      <div className="pw-section">
        {/* Ambient breathing radial glows & 3-layer quiet waves */}
        <div className="pw-ambient" aria-hidden="true">
          <div className="pw-glow pw-glow--purple" />
          <div className="pw-glow pw-glow--orange" />
          <div className="pw-wave pw-wave--1" />
          <div className="pw-wave pw-wave--2" />
          <div className="pw-wave pw-wave--3" />
        </div>

        <div className="pw-inner">
          {/* Header row */}
          <div className="pw-header">
            <div className="pw-header-copy">
              <h2 id="pw-section-title" className="pw-title">
                {header.title.replace(/Learning Pathways$/i, '').trim()}{' '}
                <span className="pw-title-accent">Learning Pathways</span>
              </h2>
              <p className="pw-subtitle">{header.subtitle}</p>
            </div>

            <div className="pw-badge" aria-label={header.badge}>
              <span className="pw-badge-dot" aria-hidden="true" />
              <span>{header.badge}</span>
            </div>
          </div>

          {/* Segmented Tab Bar */}
          <div
            ref={tablistRef}
            className="pw-tablist"
            role="tablist"
            aria-label="Learning pathways by qualification"
          >
            <div
              className={`pw-tab-pill${pillStyle.ready ? ' is-ready' : ''}`}
              aria-hidden="true"
              style={{
                width: `${pillStyle.width}px`,
                height: `${pillStyle.height}px`,
                transform: `translate3d(${pillStyle.x}px, ${pillStyle.y}px, 0)`,
              }}
            />
            {tabs.map((tab, index) => {
              const isActive = index === activeIndex;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[index] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`pw-tab-${tab.id}`}
                  aria-selected={isActive}
                  aria-controls={`pw-panel-${tab.id}`}
                  tabIndex={isActive ? 0 : -1}
                  className={`pw-tab${isActive ? ' is-active' : ''}`}
                  onClick={() => selectTab(index, false)}
                  onKeyDown={(e) => handleTabKeyDown(e, index)}
                >
                  <span className="pw-tab-code" aria-hidden="true">
                    {tab.code}
                  </span>
                  <span className="pw-tab-label">{tab.tabLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Dark Navy Panel */}
          <div
            id={`pw-panel-${activeTab.id}`}
            role="tabpanel"
            aria-labelledby={`pw-tab-${activeTab.id}`}
            aria-live="polite"
            className="pw-panel"
          >
            <div className="pw-panel-wave" aria-hidden="true" />

            <div key={activeTab.id} className="pw-panel-grid">
              {/* Left Column */}
              <div className="pw-panel-left">
                <p className="pw-kicker pw-rise" style={{ '--pw-stagger': '0ms' }}>
                  {activeTab.kicker}
                </p>

                <h3 className="pw-panel-heading pw-rise" style={{ '--pw-stagger': '70ms' }}>
                  {activeTab.title}
                </h3>

                <p className="pw-panel-desc pw-rise" style={{ '--pw-stagger': '140ms' }}>
                  {activeTab.description}
                </p>

                <div className="pw-stats pw-rise" style={{ '--pw-stagger': '210ms' }}>
                  <div className="pw-stat">
                    <span className="pw-stat-value">
                      {animatedLearners.toLocaleString('en-IN')}
                      {activeTab.learnersSuffix}
                    </span>
                    <span className="pw-stat-label">{activeTab.learnersLabel}</span>
                  </div>

                  <div className="pw-stat-divider" aria-hidden="true" />

                  <div className="pw-stat">
                    <span className="pw-stat-value">{activeTab.duration}</span>
                    <span className="pw-stat-label">{activeTab.durationLabel}</span>
                  </div>
                </div>

                <div className="pw-cta-wrap pw-rise" style={{ '--pw-stagger': '280ms' }}>
                  <Link className="pw-cta" to={activeTab.ctaHref}>
                    <span>{activeTab.ctaLabel}</span>
                    <span className="pw-cta-arrow" aria-hidden="true">
                      →
                    </span>
                  </Link>
                </div>
              </div>

              {/* Right Column: Programme Preview Cards */}
              <div className="pw-panel-right">
                <ul className="pw-card-stack" aria-label={`${activeTab.tabLabel} preview programmes`}>
                  {previewProgrammes.map((prog, cardIndex) => (
                    <li
                      key={prog.id}
                      className="pw-card-item pw-fan"
                      style={{ '--pw-fan-delay': `${cardIndex * 120}ms` }}
                    >
                      <Link
                        to={`/courses?qualification=${encodeURIComponent(activeTab.qualification)}`}
                        className="pw-card"
                      >
                        <div className="pw-card-top">
                          <span className="pw-card-tag">{prog.studyArea}</span>
                          <span className="pw-card-fee">{formatInrFee(prog.fee)}</span>
                        </div>
                        <h4 className="pw-card-title">{prog.title}</h4>
                        <p className="pw-card-meta">
                          {prog.university} · {formatDurationMonths(prog.months)}
                        </p>
                      </Link>
                    </li>
                  ))}

                  <li
                    className="pw-card-item pw-fan"
                    style={{ '--pw-fan-delay': `${previewProgrammes.length * 120}ms` }}
                  >
                    <Link
                      to={activeTab.ctaHref}
                      className="pw-card pw-card--more"
                    >
                      <span className="pw-more-text">
                        {remainingCount > 0
                          ? `+ ${remainingCount} more ${activeTab.qualification} ${remainingCount === 1 ? 'programme' : 'programmes'}`
                          : `+ more ${activeTab.qualification} programmes`}
                      </span>
                      <span className="pw-more-arrow" aria-hidden="true">
                        →
                      </span>
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
