import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { PROGRAMS } from '../data/programs';
import { getFeeListNotice } from '../data/fees.config';
import { TRENDING_COURSES } from '../data/trendingCourses';
import { usePlatform } from '../context/PlatformContext';
import { formatCurrencyAmount } from '../services/countryCurrencyService';
import { coursesService } from '../services/domainServices';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useReveal } from '../hooks/useReveal';
import '../styles/trending.css';

const AUTOPLAY_MS = 3600;

function FlameIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4" />
    </svg>
  );
}

function CourseFallbackIcon({ name }) {
  switch (name) {
    case 'briefcase':
      return (
        <svg className="tr-fallback-ic" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3" y="7" width="18" height="13" rx="2" />
          <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          <path d="M3 13h18" />
        </svg>
      );
    case 'coins':
      return (
        <svg className="tr-fallback-ic" viewBox="0 0 24 24" aria-hidden="true">
          <ellipse cx="9" cy="7" rx="6" ry="3" />
          <path d="M3 7v6c0 1.66 2.69 3 6 3s6-1.34 6-3V7" />
          <path d="M15 11c2.76.34 5 1.46 5 3s-2.69 3-6 3c-1.8 0-3.42-.4-4.52-1.03" />
          <path d="M9 16v3c0 1.66 2.69 3 6 3s6-1.34 6-3v-5" />
        </svg>
      );
    case 'chart':
      return (
        <svg className="tr-fallback-ic" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 20h18" />
          <rect x="5" y="12" width="3.5" height="8" rx="1" />
          <rect x="10.25" y="8" width="3.5" height="12" rx="1" />
          <rect x="15.5" y="4" width="3.5" height="16" rx="1" />
        </svg>
      );
    case 'cpu':
      return (
        <svg className="tr-fallback-ic" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="6" y="6" width="12" height="12" rx="2" />
          <rect x="9.5" y="9.5" width="5" height="5" rx="0.5" />
          <path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3" />
        </svg>
      );
    case 'megaphone':
    default:
      return (
        <svg className="tr-fallback-ic" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M18 8a3 3 0 0 1 0 6" />
          <path d="M10 8v11a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1v-5" />
          <path d="M12 8h0l4.52-3.77A1 1 0 0 1 18 5v12a1 1 0 0 1-1.48.77L12 14H5a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" />
        </svg>
      );
  }
}

export default function TrendingCoursesSection({
  maxItems = 5,
  courses = TRENDING_COURSES,
  layout = 'carousel',
}) {
  const { countryCode, currencyCode } = usePlatform();
  const displayCourses = useMemo(() => {
    const sliced = maxItems ? courses.slice(0, maxItems) : courses;
    return sliced.map((course) => {
      const program =
        PROGRAMS.find((p) => p.id === course.programId || p.slug === course.slug) || null;
      if (!program) return course;
      const pricing = coursesService.getCoursePriceForCountry(program, countryCode);
      return {
        ...course,
        price: formatCurrencyAmount(pricing.totalFee, countryCode),
        emi: `${formatCurrencyAmount(pricing.monthlyEmi, countryCode)}/mo`,
      };
    });
  }, [courses, maxItems, countryCode]);
  const reducedMotion = useReducedMotion();
  const [active, setActive] = useState(0);
  const [stageWidth, setStageWidth] = useState(1052);
  const [imgStatus, setImgStatus] = useState({});

  const stageRef = useRef(null);
  const imgRefs = useRef({});
  const activeRef = useRef(0);
  const pausedRef = useRef(false);
  const timerRef = useRef(null);
  const swipeStartRef = useRef(null);

  const count = displayCourses.length;

  useEffect(() => {
    const loaded = {};
    displayCourses.forEach((course) => {
      const img = imgRefs.current[course.rank];
      if (img && img.complete && img.naturalWidth > 0) {
        loaded[course.rank] = 'loaded';
      }
    });
    if (Object.keys(loaded).length > 0) {
      setImgStatus((prev) => ({ ...prev, ...loaded }));
    }
  }, [displayCourses]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const updateWidth = () => {
      if (el.clientWidth) setStageWidth(el.clientWidth);
    };
    updateWidth();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateWidth);
      ro.observe(el);
      return () => ro.disconnect();
    }

    window.addEventListener('resize', updateWidth, { passive: true });
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  const clearCycle = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const go = useCallback(
    (nextIndex) => {
      const resolved = ((nextIndex % count) + count) % count;
      activeRef.current = resolved;
      setActive(resolved);
    },
    [count]
  );

  const startCycle = useCallback(() => {
    clearCycle();
    if (reducedMotion || pausedRef.current) return;

    timerRef.current = setTimeout(() => {
      go(activeRef.current + 1);
    }, AUTOPLAY_MS);
  }, [clearCycle, reducedMotion, go]);

  useEffect(() => {
    startCycle();
    return () => clearCycle();
  }, [active, startCycle, clearCycle]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) {
        clearCycle();
      } else if (!pausedRef.current) {
        startCycle();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [clearCycle, startCycle]);

  const handleMouseEnter = () => {
    pausedRef.current = true;
    clearCycle();
  };

  const handleMouseLeave = () => {
    pausedRef.current = false;
    startCycle();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      go(activeRef.current - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      go(activeRef.current + 1);
    }
  };

  const handlePointerDown = (e) => {
    if (e.button && e.button !== 0) return;
    swipeStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
      go(dx < 0 ? activeRef.current + 1 : activeRef.current - 1);
    }
  };

  const handlePointerCancel = () => {
    swipeStartRef.current = null;
  };

  const dx = Math.min(340, stageWidth * 0.78);
  const [editorialRef, editorialVisible] = useReveal({ threshold: 0.08 });

  if (layout === 'editorial') {
    const [leadCourse, ...otherCourses] = displayCourses;

    const renderFacts = (course) => (
      <ul className="su-tr-facts" aria-label="Course details">
        <li>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="4" y="5" width="16" height="15" rx="2" />
            <path d="M8 3v4M16 3v4M4 10h16" />
          </svg>
          Starts {course.startDate}
        </li>
        <li>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" />
          </svg>
          {course.rating} rating
        </li>
        <li>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="9" cy="8" r="3.2" />
            <path d="M3.5 19a5.5 5.5 0 0 1 11 0M16 5.5a3 3 0 0 1 0 5.6M17.5 14a5 5 0 0 1 3 5" />
          </svg>
          {course.learners} learners
        </li>
      </ul>
    );

    const renderSeats = (course) => {
      const pct = Math.round(((course.totalSeats - course.seatsLeft) / course.totalSeats) * 100);
      return (
        <div className="su-tr-seats">
          <div className="su-tr-seats-row">
            <span>
              <strong>{course.seatsLeft} seats left</strong> of {course.totalSeats}
            </span>
            <span>{pct}% filled</span>
          </div>
          <div className="su-tr-seats-bar" aria-hidden="true">
            <i style={{ width: `${pct}%` }} />
          </div>
        </div>
      );
    };

    return (
      <section
        ref={editorialRef}
        className={`su-tr-sec su-reveal${editorialVisible ? ' is-visible' : ''}`}
        id="trending"
        aria-labelledby="trending-heading"
      >
        <div className="su-wrap">
          <div className="su-sec-head">
            <div className="su-sec-head-copy">
              <div className="su-eyebrow">In-Demand Now</div>
              <h2 id="trending-heading" className="su-h2">
                In-Demand Courses
              </h2>
              <p className="su-lead">
                Explore our featured MBA and Postgraduate Diploma tracks across management, finance,
                data analytics, AI, and marketing.
              </p>
            </div>
            <Link className="su-link-arrow" to="/courses">
              <span>View all courses</span>
              <span className="su-arrow" aria-hidden="true">
                →
              </span>
            </Link>
          </div>

          {leadCourse && (
            <article className="su-tr-lead su-stagger" style={{ '--su-delay': '40ms' }}>
              <div className="su-tr-media">
                <span className="su-tr-rank-pill">Featured · #{leadCourse.rank}</span>
                <img
                  src={leadCourse.banner}
                  alt={leadCourse.bannerAlt}
                  loading="lazy"
                  decoding="async"
                />
                <div className="su-tr-media-overlay" aria-hidden="true" />
                <div className="su-tr-media-caption">
                  <span className="su-tr-media-meta">{leadCourse.university}</span>
                  <span className="su-tr-media-meta">{leadCourse.rating} ★</span>
                </div>
              </div>

              <div className="su-tr-body">
                <div>
                  <h3 className="su-tr-card-title">{leadCourse.title}</h3>
                  <p className="su-tr-meta">
                    {leadCourse.meta} · {leadCourse.university}
                  </p>
                </div>

                {renderFacts(leadCourse)}

                <div className="su-tr-skills">
                  {leadCourse.skills.map((skill) => (
                    <span key={skill} className="su-tr-skill">
                      {skill}
                    </span>
                  ))}
                </div>

                {renderSeats(leadCourse)}

                <div className="su-tr-foot">
                  <div>
                    <div className="su-tr-price">{leadCourse.price}</div>
                    <div className="su-tr-emi">or {leadCourse.emi} at 0% EMI</div>
                  </div>
                  <Link className="su-btn su-tr-lead-btn" to={leadCourse.href}>
                    <span>View details</span>
                    <span className="su-arrow" aria-hidden="true">
                      →
                    </span>
                  </Link>
                </div>
              </div>
            </article>
          )}

          <div className="su-tr-grid">
            {otherCourses.map((course, idx) => (
              <article
                key={course.rank}
                className="su-tr-card su-stagger"
                style={{ '--su-delay': `${Math.min((idx + 1) * 70, 350)}ms` }}
              >
                <div className="su-tr-media">
                  <span className="su-tr-rank-pill">#{course.rank} · In-Demand</span>
                  <img
                    src={course.banner}
                    alt={course.bannerAlt}
                    loading="lazy"
                    decoding="async"
                  />
                  <div className="su-tr-media-overlay" aria-hidden="true" />
                  <div className="su-tr-media-caption">
                    <span className="su-tr-media-meta">{course.university}</span>
                    <span className="su-tr-media-meta">{course.rating} ★</span>
                  </div>
                </div>

                <div className="su-tr-body">
                  <div>
                    <h3 className="su-tr-card-title">{course.title}</h3>
                    <p className="su-tr-meta">{course.meta}</p>
                  </div>

                  {renderFacts(course)}

                  <div className="su-tr-skills">
                    {course.skills.map((skill) => (
                      <span key={skill} className="su-tr-skill">
                        {skill}
                      </span>
                    ))}
                  </div>

                  {renderSeats(course)}

                  <div className="su-tr-foot">
                    <div>
                      <div className="su-tr-price">{course.price}</div>
                      <div className="su-tr-emi">or {course.emi} at 0% EMI</div>
                    </div>
                    <Link className="su-btn su-btn--outline" to={course.href}>
                      <span>View details</span>
                      <span className="su-arrow" aria-hidden="true">
                        →
                      </span>
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <p className="su-tr-note">
            {getFeeListNotice(currencyCode)} Seat availability, ratings and learner counts shown
            above are sample preview indicators.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="tr-sec" id="trending">
      <div className="tr-wrap">
        <div className="tr-pill">
          <FlameIcon />
          <span>In-Demand Now</span>
        </div>
        <h2 className="tr-title">
          In-Demand <span>Courses</span>
        </h2>
        <p className="tr-sub">
          Explore our featured MBA and Postgraduate Diploma tracks. Seat availability, ratings and
          learner counts shown below are sample preview indicators.
        </p>

        <div
          className="tr-stage-wrap"
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        >
          <button
            type="button"
            className="tr-navbtn tr-prev"
            aria-label="Previous in-demand course"
            onClick={() => go(activeRef.current - 1)}
          >
            ‹
          </button>

          <div
            ref={stageRef}
            className="tr-stage"
            role="region"
            aria-roledescription="carousel"
            aria-label="In demand courses"
            tabIndex={0}
            onKeyDown={handleKeyDown}
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerCancel}
          >
          {displayCourses.map((course, idx) => {
            let k = idx - active;
            if (k > count / 2) k -= count;
            if (k < -count / 2) k += count;

            const isActive = k === 0;
            const isNear = Math.abs(k) === 1;
            const isFar = Math.abs(k) > 1;

            const tx = isActive ? 0 : isNear ? k * dx : Math.sign(k) * dx * 1.55;
            const scale = isActive ? 1 : isNear ? 0.82 : 0.66;
            const opacity = isActive ? 1 : isNear ? 1 : 0.7;
            const zIndex = isActive ? 10 : isNear ? 5 : 1;

            const status = imgStatus[course.rank];
            const showImg = status !== 'error';

            return (
              <article
                key={course.rank}
                className={`tr-card${isActive ? ' is-active' : ''}${isNear ? ' is-side' : ''}`}
                aria-hidden={!isActive}
                style={{
                  '--tr-tint': course.tintBg,
                  '--tr-accent': course.accent,
                  transform: `translateX(${tx}px) scale(${scale})`,
                  opacity,
                  zIndex,
                  pointerEvents: isFar ? 'none' : 'auto',
                }}
                onClick={isNear ? () => go(idx) : undefined}
              >
                <div className={`tr-banner${status === 'loaded' ? ' has-img' : ''}`}>
                  <CourseFallbackIcon name={course.icon} />
                  {showImg && (
                    <img
                      ref={(el) => {
                        imgRefs.current[course.rank] = el;
                      }}
                      className="tr-banner-img"
                      src={course.banner}
                      alt={course.bannerAlt}
                      loading="lazy"
                      draggable="false"
                      onLoad={() =>
                        setImgStatus((prev) => ({ ...prev, [course.rank]: 'loaded' }))
                      }
                      onError={() =>
                        setImgStatus((prev) => ({ ...prev, [course.rank]: 'error' }))
                      }
                    />
                  )}
                  <span className="tr-badge">
                    <FlameIcon />
                    In-Demand
                  </span>
                  <span className="tr-rank">{course.rank}</span>
                </div>

                <div className="tr-body">
                  <h3 className="tr-ctitle">{course.title}</h3>
                  <p className="tr-meta">{course.meta}</p>

                  <ul className="tr-info" aria-label="Course details">
                    <li>
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <rect x="4" y="5" width="16" height="15" rx="2" />
                        <path d="M8 3v4M16 3v4M4 10h16" />
                      </svg>
                      Starts {course.startDate}
                    </li>
                    <li>
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" />
                      </svg>
                      {course.rating} rating
                    </li>
                    <li>
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <circle cx="9" cy="8" r="3.2" />
                        <path d="M3.5 19a5.5 5.5 0 0 1 11 0M16 5.5a3 3 0 0 1 0 5.6M17.5 14a5 5 0 0 1 3 5" />
                      </svg>
                      {course.learners} learners
                    </li>
                  </ul>

                  <div className="tr-chips">
                    {course.skills.map((skill) => (
                      <span key={skill} className="tr-chip">
                        {skill}
                      </span>
                    ))}
                  </div>

                  <div className="tr-seats">
                    <div className="tr-seats-row">
                      <span className={`tr-seats-left${course.seatsLeft <= 10 ? ' is-low' : ''}`}>
                        {course.seatsLeft} seats left
                      </span>
                      <span className="tr-seats-total">of {course.totalSeats}</span>
                    </div>
                    <div className="tr-seats-bar" aria-hidden="true">
                      <i
                        style={{
                          width: `${Math.round(
                            ((course.totalSeats - course.seatsLeft) / course.totalSeats) * 100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="tr-spacer" />
                  <div className="tr-pricing">
                    <div className="tr-price">{course.price}</div>
                    <div className="tr-emi">or {course.emi} at 0% EMI</div>
                  </div>
                  <Link
                    className="tr-enrol"
                    to={course.href}
                    tabIndex={isActive ? 0 : -1}
                    onClick={(e) => {
                      if (!isActive) e.preventDefault();
                    }}
                  >
                    View details{' '}
                    <span className="tr-arrow" aria-hidden="true">
                      →
                    </span>
                  </Link>
                </div>
              </article>
            );
          })}
          </div>

          <button
            type="button"
            className="tr-navbtn tr-next"
            aria-label="Next in-demand course"
            onClick={() => go(activeRef.current + 1)}
          >
            ›
          </button>
        </div>

        <div className="tr-controls">
          <div className="tr-dots" role="group" aria-label="Choose in-demand course">
            {displayCourses.map((course, idx) => (
              <button
                key={course.rank}
                type="button"
                className="tr-dot"
                aria-label={`Go to ${course.title}`}
                aria-current={idx === active ? 'true' : 'false'}
                onClick={() => go(idx)}
              />
            ))}
          </div>
        </div>

        <div className="tr-footer">
          <Link className="btn tr-all-btn" to="/courses">
            View all courses
          </Link>
        </div>
      </div>
    </section>
  );
}
