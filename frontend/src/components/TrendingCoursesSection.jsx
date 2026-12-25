import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PROGRAMS } from '../data/programs';
import { getFeeListNotice } from '../data/fees.config';
import { TRENDING_COURSES } from '../data/trendingCourses';
import { usePlatform } from '../context/PlatformContext';
import { formatCurrencyAmount } from '../services/countryCurrencyService';
import { coursesService } from '../services/domainServices';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useReveal } from '../hooks/useReveal';
import { navigateFromCardClick } from '../utils/cardNavigation';

const AUTOPLAY_MS = 3800;

export default function TrendingCoursesSection({
  maxItems = 5,
  courses = TRENDING_COURSES,
  layout = 'carousel',
}) {
  const navigate = useNavigate();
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
        field: program.field || '',
        description: program.tagline || '',
        hybrid: program.hybrid || '',
        price: formatCurrencyAmount(pricing.totalFee, countryCode),
        emi: `${formatCurrencyAmount(pricing.monthlyEmi, countryCode)}/mo`,
      };
    });
  }, [courses, maxItems, countryCode]);
  const reducedMotion = useReducedMotion();
  const [active, setActive] = useState(0);
  const [spotlightNonce, setSpotlightNonce] = useState(0);
  const [isSpotlightPaused, setIsSpotlightPaused] = useState(false);

  const activeRef = useRef(0);
  const pausedRef = useRef(false);
  const timerRef = useRef(null);

  const count = displayCourses.length;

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
      setSpotlightNonce((n) => n + 1);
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
  }, [active, spotlightNonce, startCycle, clearCycle]);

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
    setIsSpotlightPaused(true);
    clearCycle();
  };

  const handleMouseLeave = () => {
    pausedRef.current = false;
    setIsSpotlightPaused(false);
    startCycle();
  };

  const [editorialRef, editorialVisible] = useReveal({ threshold: 0.08 });
  const activeCourse = displayCourses[active] || displayCourses[0];

    const renderFacts = (course) => (
      <ul className="su-tr-facts" aria-label="Course details">
        <li>
          <span className="su-tr-fact-ic" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <rect x="4" y="5" width="16" height="15" rx="2" />
              <path d="M8 3v4M16 3v4M4 10h16" />
            </svg>
          </span>
          <span>Starts {course.startDate}</span>
        </li>
        <li>
          <span className="su-tr-fact-ic" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" />
            </svg>
          </span>
          <span>{course.rating} rating</span>
        </li>
        <li>
          <span className="su-tr-fact-ic" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <circle cx="9" cy="8" r="3.2" />
              <path d="M3.5 19a5.5 5.5 0 0 1 11 0M16 5.5a3 3 0 0 1 0 5.6M17.5 14a5 5 0 0 1 3 5" />
            </svg>
          </span>
          <span>{course.learners} learners</span>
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

          <div
            className={`su-tr-spotlight${isSpotlightPaused ? ' is-paused' : ''}`}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
          >
            <div className="su-tr-list" role="tablist" aria-label="Featured courses">
              {displayCourses.map((course, idx) => {
                const isSelected = idx === active;
                return (
                  <button
                    key={course.rank}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    className={`su-tr-item${isSelected ? ' is-active' : ''}`}
                    onClick={() => go(idx)}
                  >
                    <div className="su-tr-item-top">
                      <span className="su-tr-item-rank">#{course.rank}</span>
                      <span className="su-tr-item-title">{course.title}</span>
                    </div>
                    <div className="su-tr-item-meta">
                      {course.months} months · {course.price}
                    </div>
                    {isSelected && (
                      <span className="su-tr-item-bar" aria-hidden="true">
                        <i key={`bar-${active}-${spotlightNonce}`} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {activeCourse && (
              <article
                key={`${activeCourse.rank}-${spotlightNonce}`}
                className="su-tr-preview"
                role="tabpanel"
                aria-label={activeCourse.title}
                style={{ cursor: 'pointer' }}
                onClick={(e) => navigateFromCardClick(e, navigate, activeCourse.href)}
              >
                <div className="su-tr-preview-top">
                  <div className="su-tr-preview-thumb">
                    <img
                      src={activeCourse.banner}
                      alt={activeCourse.bannerAlt}
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                  <div className="su-tr-preview-badges">
                    {activeCourse.field && (
                      <span className="su-tr-cat-chip">{activeCourse.field}</span>
                    )}
                    <span className="su-tr-trend-chip">Trending</span>
                  </div>
                </div>

                <div className="su-tr-preview-body">
                  <h3 className="su-tr-preview-title">{activeCourse.title}</h3>
                  <p className="su-tr-preview-meta">
                    {activeCourse.meta} · {activeCourse.university}
                  </p>
                  {activeCourse.description && (
                    <p className="su-tr-preview-desc">{activeCourse.description}</p>
                  )}

                  {renderFacts(activeCourse)}

                  <div className="su-tr-skills">
                    {activeCourse.skills.map((skill) => (
                      <span key={skill} className="su-tr-skill">
                        {skill}
                      </span>
                    ))}
                  </div>

                  {renderSeats(activeCourse)}
                </div>

                <div className="su-tr-preview-foot">
                  <div className="su-tr-price-wrap">
                    <span className="su-tr-fee-label">Total programme fee</span>
                    <div className="su-tr-price">{activeCourse.price}</div>
                    <div className="su-tr-emi">or {activeCourse.emi} at 0% EMI</div>
                  </div>
                  <Link className="su-btn su-btn--primary su-tr-preview-btn" to={activeCourse.href}>
                    <span>View details</span>
                    <span className="su-arrow" aria-hidden="true">
                      →
                    </span>
                  </Link>
                </div>
              </article>
            )}
          </div>

          <p className="su-tr-note">
            {getFeeListNotice(currencyCode)} Seat availability, ratings and learner counts shown
            above are sample preview indicators.
          </p>
        </div>
      </section>
    );
}
