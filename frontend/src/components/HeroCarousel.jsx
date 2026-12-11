import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { HERO_SLIDES } from '../data/heroSlides';
import { PROGRAMS, PROGRAM_UNIVERSITIES } from '../data/programs';
import { getFee } from '../data/fees.config';
import { usePlatform } from '../context/PlatformContext';
import { formatCurrencyAmount } from '../services/countryCurrencyService';

const EDITORIAL_TITLE_SEGMENTS = [
  ['Earn an ', 'MBA or Diploma.', ''],
  ['Knowledge That ', 'Shapes', ' Your Future.'],
  ['Grow Your Skills. ', 'Elevate', ' Your Career.'],
  ['Your Dreams ', 'Deserve', ' a Degree.'],
  ['Every Achievement Begins ', 'With a Step.', ''],
];

const HERO_TRUST_POINTS = [
  {
    id: 'partners',
    label: 'Partner university tracks (Sample)',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M9 12l2 2 4-4" />
        <circle cx="12" cy="12" r="9" />
      </svg>
    ),
  },
  {
    id: 'mentors',
    label: 'Live faculty & mentor support',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="9" cy="8" r="3" />
        <path d="M3.5 19a5.5 5.5 0 0 1 11 0M16 5.5a3 3 0 0 1 0 5.6M17.5 14a5 5 0 0 1 3 5" />
      </svg>
    ),
  },
  {
    id: 'schedules',
    label: 'Flexible online & hybrid schedules',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="4" y="5" width="16" height="15" rx="2" />
        <path d="M8 3v4M16 3v4M4 10h16" />
      </svg>
    ),
  },
];

function CohortRowIcon({ index }) {
  if (index === 0) {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 9l9-5 9 5-9 5z" />
        <path d="M6 11v5c0 1.4 2.7 2.8 6 2.8s6-1.4 6-2.8v-5" />
      </svg>
    );
  }
  if (index === 1) {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 20V10M10 20V5M16 20v-7M21 20H3" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="M8 14l3-3 2.5 2.5L17 9" />
    </svg>
  );
}

const SLIDE_DURATION_MS = 5000;

function splitWords(text, counter) {
  return text.split(' ').map((word) => {
    const wordIndex = counter.w++;
    const chars = [...word].map((ch) => ({
      ch,
      c: counter.c++,
    }));
    return { word, w: wordIndex, chars };
  });
}

function buildPreparedSlides() {
  return HERO_SLIDES.map((slide) => {
    const counter = { w: 0, c: 0 };
    const titleWords = splitWords(slide.title, counter);
    const highlightWords =
      slide.animation === 'type' ? null : splitWords(slide.highlight, counter);
    const tt = 0.25 + [...slide.title].length * 0.03 + 0.1;
    const bd =
      slide.animation === 'type'
        ? tt + 0.7
        : slide.animation === 'fade'
          ? 1.3
          : slide.animation === 'mask'
            ? 0.1 + counter.w * 0.09 + 0.6
            : 0.15 + counter.w * 0.1 + 0.5;

    return {
      ...slide,
      titleWords,
      highlightWords,
      tt: `${tt.toFixed(2)}s`,
      bd: `${bd.toFixed(2)}s`,
    };
  });
}

function renderSplitText(words, keyPrefix) {
  return words.map((wordObj, idx) => (
    <Fragment key={`${keyPrefix}-${wordObj.w}`}>
      <span className="wd" style={{ '--w': wordObj.w }}>
        <span className="in">
          {wordObj.chars.map((charObj) => (
            <span key={charObj.c} className="ch" style={{ '--c': charObj.c }}>
              {charObj.ch}
            </span>
          ))}
        </span>
      </span>
      {idx < words.length - 1 ? ' ' : null}
    </Fragment>
  ));
}

export default function HeroCarousel({ variant = 'default' }) {
  const isEditorial = variant === 'editorial';
  const { currencyCode } = usePlatform();
  const preparedSlides = useMemo(() => buildPreparedSlides(), []);
  const upcomingCohorts = useMemo(() => PROGRAMS.slice(0, 3), []);

  // Start at -1 and activate slide 0 on mount so slide 0 plays its initial reveal animation
  const [active, setActive] = useState(isEditorial ? 0 : -1);
  const [replayNonce, setReplayNonce] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const heroRef = useRef(null);
  const slideImgRefs = useRef([]);
  const timerRef = useRef(null);
  const pausedRef = useRef(false);
  const touchStartXRef = useRef(null);
  const activeRef = useRef(0);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const go = useCallback(
    (nextIndex) => {
      const len = preparedSlides.length;
      const resolved = ((nextIndex % len) + len) % len;
      activeRef.current = resolved;
      setActive(resolved);
      setReplayNonce((n) => n + 1);

      const nextImg = slideImgRefs.current[(resolved + 1) % len];
      if (nextImg && typeof nextImg.decode === 'function') {
        nextImg.decode().catch(() => {});
      }
    },
    [preparedSlides.length]
  );

  const startProgressCycle = useCallback(() => {
    clearTimer();
    if (pausedRef.current) return;
    timerRef.current = setTimeout(() => {
      go(activeRef.current + 1);
    }, SLIDE_DURATION_MS);
  }, [clearTimer, go]);

  // Trigger slide 0 entrance after first layout paint (matching original go(0) after offsetWidth)
  useEffect(() => {
    if (isEditorial) return undefined;
    const raf = requestAnimationFrame(() => {
      go(0);
    });
    return () => cancelAnimationFrame(raf);
  }, [go, isEditorial]);

  const togglePause = () => {
    setIsPaused((prev) => {
      const next = !prev;
      pausedRef.current = next;
      if (next) {
        clearTimer();
      } else {
        startProgressCycle();
      }
      return next;
    });
  };

  // Restart progress bar & auto-advance timer whenever active slide changes or replays
  useEffect(() => {
    if (active < 0) return undefined;
    startProgressCycle();
    return () => {
      clearTimer();
    };
  }, [active, replayNonce, startProgressCycle, clearTimer]);

  // Pause timer when tab is hidden, resume when visible
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden) {
        clearTimer();
      } else if (!pausedRef.current) {
        startProgressCycle();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [clearTimer, startProgressCycle]);

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowLeft') {
      go(activeRef.current - 1);
    } else if (e.key === 'ArrowRight') {
      go(activeRef.current + 1);
    }
  };

  const handleTouchStart = (e) => {
    touchStartXRef.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (touchStartXRef.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(dx) > 50) {
      go(dx < 0 ? activeRef.current + 1 : activeRef.current - 1);
    }
  };

  const currentIndex = active < 0 ? 0 : active;
  const currentSlide = preparedSlides[currentIndex] || preparedSlides[0];

  return (
    <section
      ref={heroRef}
      className={`hero${isEditorial ? ` su-hero${isPaused ? ' is-paused' : ''}` : ''}`}
      tabIndex={0}
      aria-roledescription="carousel"
      aria-label="Featured programmes"
      onKeyDown={handleKeyDown}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="slides">
        {preparedSlides.map((slide, k) => {
          const isCurrent = k === (active < 0 ? 0 : active);
          return (
            <img
              key={k}
              ref={(el) => {
                slideImgRefs.current[k] = el;
              }}
              className={`slide${isCurrent ? ' on' : ''}`}
              src={slide.image}
              alt={slide.alt}
              style={{ objectPosition: slide.objectPosition }}
            />
          );
        })}
      </div>

      <div className="shade" />

      {isEditorial && <div className="su-hero-decor" aria-hidden="true" />}

      <div className="wrap hero-grid">
        <div className="sls" id="sls">
          {preparedSlides.map((slide, n) => {
            const isCurrent = n === active;
            return (
              <article
                key={n}
                className={`sc${isCurrent ? ' on' : ''}`}
                data-a={slide.animation}
                style={{ '--tt': slide.tt, '--bd': slide.bd }}
                aria-hidden={!isCurrent}
                aria-label={`Slide ${n + 1} of ${preparedSlides.length}`}
              >
                {isEditorial ? (
                  <>
                    <div className="su-hero-badge">
                      <span className="su-hero-badge-dot" aria-hidden="true" />
                      <span>January 2027 intake (sample) · Applications open</span>
                    </div>

                    {n === 0 ? (
                      <h1 className="t su-hero-title" aria-label={slide.title}>
                        {EDITORIAL_TITLE_SEGMENTS[n]?.[0]}
                        <em className="su-hero-accent">
                          {EDITORIAL_TITLE_SEGMENTS[n]?.[1]}
                        </em>
                        {EDITORIAL_TITLE_SEGMENTS[n]?.[2]}
                      </h1>
                    ) : (
                      <h2 className="t su-hero-title" aria-label={slide.title}>
                        {EDITORIAL_TITLE_SEGMENTS[n]?.[0]}
                        <em className="su-hero-accent">
                          {EDITORIAL_TITLE_SEGMENTS[n]?.[1]}
                        </em>
                        {EDITORIAL_TITLE_SEGMENTS[n]?.[2]}
                      </h2>
                    )}

                    <p className="dsc">{slide.description}</p>

                    <div className="acts">
                      <a className="su-hero-btn su-hero-btn--pri" href="#programs">
                        <span>Explore Programs</span>
                        <span className="su-arrow" aria-hidden="true">
                          →
                        </span>
                      </a>
                      <a className="su-hero-btn su-hero-btn--ghost" href="#learning">
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <circle cx="12" cy="12" r="9" />
                          <polygon points="10 8.5 16 12 10 15.5 10 8.5" fill="currentColor" stroke="none" />
                        </svg>
                        <span>How It Works</span>
                      </a>
                    </div>

                    <ul className="su-hero-trust" aria-label="Platform highlights">
                      {HERO_TRUST_POINTS.map((item) => (
                        <li key={item.id}>
                          <span className="su-hero-trust-ic">{item.icon}</span>
                          <span>{item.label}</span>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <>
                    {n === 0 ? (
                      <h1 className="t" aria-label={slide.title}>
                        {renderSplitText(slide.titleWords, `t-${n}`)}
                      </h1>
                    ) : (
                      <h2 className="t" aria-label={slide.title}>
                        {renderSplitText(slide.titleWords, `t-${n}`)}
                      </h2>
                    )}
                    <p className="hi">
                      {slide.animation === 'type'
                        ? slide.highlight
                        : renderSplitText(slide.highlightWords, `h-${n}`)}
                    </p>
                    <p className="dsc">{slide.description}</p>
                    <div className="acts">
                      {slide.primaryCta.href.startsWith('/') ? (
                        <Link
                          className={`btn ${
                            slide.primaryCta.label === 'Explore Programmes' ? 'sweep' : 'pri'
                          }`}
                          to={slide.primaryCta.href}
                        >
                          {slide.primaryCta.label}
                        </Link>
                      ) : (
                        <a
                          className={`btn ${
                            slide.primaryCta.label === 'Explore Programmes' ? 'sweep' : 'pri'
                          }`}
                          href={slide.primaryCta.href}
                        >
                          {slide.primaryCta.label}
                        </a>
                      )}
                      {slide.secondaryCta.href.startsWith('/') ? (
                        <Link className="btn ghost" to={slide.secondaryCta.href}>
                          {slide.secondaryCta.label}
                        </Link>
                      ) : (
                        <a className="btn ghost" href={slide.secondaryCta.href}>
                          {slide.secondaryCta.label}
                        </a>
                      )}
                    </div>
                    <ul className="pts">
                      {slide.points.map((point, q) => (
                        <li key={point} style={{ '--q': q }}>
                          {point}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </article>
            );
          })}
        </div>

        {isEditorial && (
          <div className="su-hero-aside-wrap">
            <aside className="su-hero-aside" aria-label="Upcoming cohorts">
              <div className="su-hero-aside-top">
                <div>
                  <span className="su-hero-aside-tag">Next intake · Sample</span>
                  <h3 className="su-hero-aside-title">Upcoming cohorts</h3>
                </div>
                <span className="su-hero-aside-pill">
                  <span className="su-hero-pill-dot" aria-hidden="true" />
                  <span>Applications open</span>
                </span>
              </div>

              <div className="su-hero-cohort-list">
                {upcomingCohorts.map((program, idx) => (
                  <Link
                    key={program.id}
                    to={`/courses/${program.slug}`}
                    className="su-hero-cohort-row"
                  >
                    <span className="su-hero-cohort-ic" aria-hidden="true">
                      <CohortRowIcon index={idx} />
                    </span>
                    <span className="su-hero-cohort-copy">
                      <strong>{program.title}</strong>
                      <span>
                        {program.months} months · {program.hybrid ? 'Online & Hybrid' : '100% Online'}
                      </span>
                    </span>
                    <span className="su-hero-cohort-right">
                      {formatCurrencyAmount(getFee(program.id, currencyCode), currencyCode)}
                    </span>
                  </Link>
                ))}
              </div>

              <div className="su-hero-intake-foot">
                <div className="su-hero-intake-meta">
                  <span>January 2027 intake (sample)</span>
                  <strong>Closes 2 weeks prior</strong>
                </div>
                <div className="su-hero-intake-track" aria-hidden="true">
                  <span className="su-hero-intake-fill" />
                </div>
              </div>
            </aside>

            <div className="su-hero-float" aria-label="Programme tracks summary">
              <span className="su-hero-float-ic" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <path d="M12 3l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" />
                </svg>
              </span>
              <div className="su-hero-float-copy">
                <strong>
                  {PROGRAMS.length} MBA &amp; PGD Tracks
                </strong>
                <span>{PROGRAM_UNIVERSITIES.length} partner institutions (sample)</span>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="wrap ctl">
        <div className="nav2">
          <button
            type="button"
            id="pv"
            aria-label="Previous slide"
            onClick={() => go(activeRef.current - 1)}
          >
            ‹
          </button>
          <div id="dots" role="group" aria-label="Choose slide">
            {preparedSlides.map((_, k) => (
              <button
                key={k}
                type="button"
                aria-label={`Go to slide ${k + 1}`}
                aria-current={k === (active < 0 ? 0 : active) ? 'true' : 'false'}
                onClick={() => go(k)}
              />
            ))}
          </div>
          <button
            type="button"
            id="nx"
            aria-label="Next slide"
            onClick={() => go(activeRef.current + 1)}
          >
            ›
          </button>
        </div>

        {isEditorial && (
          <div className="su-hero-meta-ctl">
            <span className="su-hero-counter" aria-live="polite">
              {String((active < 0 ? 0 : active) + 1).padStart(2, '0')} /{' '}
              {String(preparedSlides.length).padStart(2, '0')}
            </span>
            <button
              type="button"
              className="su-hero-pause"
              aria-pressed={isPaused}
              aria-label={isPaused ? 'Play hero slides' : 'Pause hero slides'}
              onClick={togglePause}
            >
              {isPaused ? 'Play' : 'Pause'}
            </button>
          </div>
        )}
      </div>

      {isEditorial && (
        <div className="su-hero-progress" aria-hidden="true">
          <i key={`${active}-${replayNonce}`} />
        </div>
      )}
    </section>
  );
}
