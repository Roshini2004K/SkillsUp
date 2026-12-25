import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { usePlatform } from '../context/PlatformContext';
import { coursesService, usePublishedCourses } from '../services/domainServices';
import { formatCurrencyAmount, listSupportedCountries } from '../services/countryCurrencyService';
import { getFeeListNotice } from '../data/fees.config';
import { navigateFromCardClick } from '../utils/cardNavigation';
import {
  ADMISSION_JOURNEY_STEPS,
  EXPLORE_CLOSING_CTA,
  EXPLORE_CURRICULUM_INFO,
  EXPLORE_HERO,
  EXPLORE_TRUST_PILLARS,
  LEVEL_DESCRIPTIONS,
} from '../data/explore';
import {
  useCardSpotlight,
  useCountUp,
  useInViewOnce,
  usePrefersReducedMotion,
  useStaggeredReveal,
} from '../components/explore/useExploreEffects';
import '../styles/explorePage.css';

const CORE_LEVELS = ['UG', 'PG', 'Diploma', 'Certificate'];
const DISCIPLINE_ACCENTS = ['#6D4CD2', '#E8741C', '#0D8A7C', '#24105C', '#B84D08'];

function ArrowRightIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

/**
 * Selects a balanced subset of programmes across different qualification levels,
 * academic fields, and institutions so no single track dominates the preview.
 */
function buildBalancedPreview(courses, limit = 9) {
  if (!Array.isArray(courses) || courses.length <= limit) {
    return courses || [];
  }

  const byLevel = new Map();
  for (const c of courses) {
    const lvl = c.programmeLevel || c.degree || c.level || 'Other';
    if (!byLevel.has(lvl)) byLevel.set(lvl, []);
    byLevel.get(lvl).push(c);
  }

  const selected = [];
  const usedIds = new Set();
  const usedFields = new Set();
  const usedInstitutions = new Set();
  const levelKeys = Array.from(byLevel.keys());

  let pass = 0;
  while (selected.length < limit && pass < 12) {
    let addedInPass = false;
    for (const lvl of levelKeys) {
      if (selected.length >= limit) break;
      const bucket = byLevel.get(lvl) || [];
      const candidate =
        bucket.find(
          (c) =>
            !usedIds.has(c.id) &&
            !usedFields.has(c.field || c.academicStream) &&
            !usedInstitutions.has(c.university)
        ) ||
        bucket.find(
          (c) => !usedIds.has(c.id) && !usedFields.has(c.field || c.academicStream)
        ) ||
        bucket.find((c) => !usedIds.has(c.id));

      if (candidate) {
        selected.push(candidate);
        usedIds.add(candidate.id);
        if (candidate.field || candidate.academicStream) {
          usedFields.add(candidate.field || candidate.academicStream);
        }
        if (candidate.university) {
          usedInstitutions.add(candidate.university);
        }
        addedInPass = true;
      }
    }
    if (!addedInPass) break;
    pass += 1;
  }

  return selected;
}

function CountUpNumber({ value, active, reducedMotion }) {
  const animated = useCountUp(value, active, reducedMotion);
  return <>{animated}</>;
}

export default function ProgramPage({ onNavigate }) {
  const navigate = useNavigate();
  const { countryCode, currencyCode, setCurrency } = usePlatform();
  const {
    courses: rawCourses,
    metadata: rawMetadata,
    loading,
    error,
    refresh,
  } = usePublishedCourses();

  const reducedMotion = usePrefersReducedMotion();
  const pageRef = useRef(null);
  const heroStatsRef = useRef(null);
  const levelsSectionRef = useRef(null);

  const heroStatsInView = useInViewOnce(heroStatsRef, reducedMotion);
  const levelsInView = useInViewOnce(levelsSectionRef, reducedMotion);

  const cardSpotlight = useCardSpotlight({ tilt: false, reducedMotion });
  const programmeCardEffects = useCardSpotlight({ tilt: true, reducedMotion });

  // Only include published programmes from the catalogue
  const publishedCourses = useMemo(
    () => (rawCourses || []).filter((c) => c.isPublished !== false),
    [rawCourses]
  );

  const catalogMetadata = useMemo(
    () => coursesService.getFilterMetadata(publishedCourses),
    [publishedCourses]
  );

  const [selectedField, setSelectedField] = useState('All');
  const [selectedLevel, setSelectedLevel] = useState('All');
  const [showAllExplorer, setShowAllExplorer] = useState(false);
  const [tuitionLevelFilter, setTuitionLevelFilter] = useState('All');
  const [tuitionFieldFilter, setTuitionFieldFilter] = useState('All');
  const [showAllTuitionRows, setShowAllTuitionRows] = useState(false);

  const supportedCountries = useMemo(() => listSupportedCountries(), []);
  const activeCurrencyCountry = useMemo(
    () => supportedCountries.find((c) => c.currency === currencyCode) || supportedCountries[0],
    [supportedCountries, currencyCode]
  );

  // Section 2: Dynamic Academic Disciplines derived strictly from published offerings
  const academicFieldCards = useMemo(() => {
    const fieldMap = new Map();
    for (const c of publishedCourses) {
      const fieldName = c.field || c.academicStream;
      if (!fieldName) continue;
      if (!fieldMap.has(fieldName)) {
        fieldMap.set(fieldName, {
          name: fieldName,
          count: 0,
          levels: new Set(),
          institutions: new Set(),
        });
      }
      const entry = fieldMap.get(fieldName);
      entry.count += 1;
      if (c.degree || c.programmeLevel || c.level) {
        entry.levels.add(c.degree || c.programmeLevel || c.level);
      }
      if (c.university) {
        entry.institutions.add(c.university);
      }
    }

    return Array.from(fieldMap.values())
      .map((entry, idx) => ({
        name: entry.name,
        count: entry.count,
        levels: Array.from(entry.levels).slice(0, 3),
        institutionCount: entry.institutions.size,
        accent: DISCIPLINE_ACCENTS[idx % DISCIPLINE_ACCENTS.length],
        href: `/courses?field=${encodeURIComponent(entry.name)}`,
      }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [publishedCourses]);

  const fieldOptions = useMemo(
    () => ['All', ...academicFieldCards.map((f) => f.name)],
    [academicFieldCards]
  );

  // Orbit floating tags derived from real published disciplines / levels
  const orbitTags = useMemo(() => {
    const tags = [];
    for (const field of academicFieldCards.slice(0, 4)) {
      tags.push(field.name);
    }
    return tags;
  }, [academicFieldCards]);

  // Section 3: Four Qualification Level cards (UG, PG, Diploma, Certificate) with real counts & bar widths
  const totalPublishedCount = publishedCourses.length;

  const fourLevelCards = useMemo(() => {
    const total = Math.max(1, totalPublishedCount);
    return CORE_LEVELS.map((lvl, index) => {
      const matching = publishedCourses.filter((c) => c.programmeLevel === lvl);
      const durations = matching
        .map((c) => Number(c.months))
        .filter((m) => Number.isFinite(m) && m > 0);
      const minMonths = durations.length ? Math.min(...durations) : null;
      const maxMonths = durations.length ? Math.max(...durations) : null;
      const durationLabel =
        minMonths && maxMonths
          ? minMonths === maxMonths
            ? `${minMonths} months`
            : `${minMonths}–${maxMonths} months`
          : matching.length > 0
            ? 'Duration varies'
            : 'No active programmes';

      const distinctQualifications = [
        ...new Set(matching.map((c) => c.degree || c.level).filter(Boolean)),
      ];

      const copy = LEVEL_DESCRIPTIONS[lvl] || {
        title: lvl,
        includedLabels: distinctQualifications.join(' · '),
        summary: 'Structured 100% online programmes across verified academic disciplines.',
        highlight: '100% Online',
      };

      const sharePct = totalPublishedCount > 0 ? Math.round((matching.length / total) * 100) : 0;

      return {
        level: lvl,
        count: matching.length,
        sharePct,
        durationLabel,
        qualifications: distinctQualifications,
        accent: DISCIPLINE_ACCENTS[index % DISCIPLINE_ACCENTS.length],
        ...copy,
        href: `/courses?programmeLevel=${encodeURIComponent(lvl)}`,
      };
    });
  }, [publishedCourses, totalPublishedCount]);

  // Distinct active levels for hero stat & tuition filter
  const activeLevelCount = useMemo(() => {
    const levels = catalogMetadata.programmeLevels || rawMetadata.programmeLevels || [];
    return levels.filter((lvl) => publishedCourses.some((c) => c.programmeLevel === lvl)).length;
  }, [catalogMetadata.programmeLevels, rawMetadata.programmeLevels, publishedCourses]);

  // Section 4: Programme Finder
  const allMatchingExplorerCourses = useMemo(() => {
    return publishedCourses.filter((c) => {
      const courseField = c.field || c.academicStream;
      if (selectedField !== 'All' && courseField !== selectedField) return false;
      if (selectedLevel !== 'All' && c.programmeLevel !== selectedLevel) return false;
      return true;
    });
  }, [publishedCourses, selectedField, selectedLevel]);

  const displayedExplorerCourses = useMemo(() => {
    if (showAllExplorer) return allMatchingExplorerCourses;
    return buildBalancedPreview(allMatchingExplorerCourses, 9);
  }, [allMatchingExplorerCourses, showAllExplorer]);

  // Section 5: Curriculum availability check from actual published data
  const coursesWithVerifiedCurriculum = useMemo(
    () =>
      publishedCourses.filter(
        (c) => Array.isArray(c.curriculum) && c.curriculum.length > 0
      ),
    [publishedCourses]
  );

  // Section 6: Tuition & Fees derived from all eligible published programmes
  const allTuitionRows = useMemo(() => {
    const list = publishedCourses.filter((c) => {
      if (tuitionLevelFilter !== 'All' && c.programmeLevel !== tuitionLevelFilter) return false;
      const courseField = c.field || c.academicStream;
      if (tuitionFieldFilter !== 'All' && courseField !== tuitionFieldFilter) return false;
      return true;
    });

    return list.map((course) => {
      const pricing = coursesService.getCoursePriceForCountry(course, countryCode);
      const hasValidFee = Boolean(pricing?.feeAvailable && Number(pricing?.totalFee) > 0);
      return {
        id: course.id,
        slug: course.slug,
        title: course.title,
        qualification: course.degree || course.programme || course.level || course.programmeLevel,
        field: course.field || course.academicStream || 'General',
        months: course.months,
        totalFee: pricing.totalFee,
        currency: pricing.currency || currencyCode,
        hasValidFee,
      };
    });
  }, [publishedCourses, tuitionLevelFilter, tuitionFieldFilter, countryCode, currencyCode]);

  const visibleTuitionRows = useMemo(
    () => (showAllTuitionRows ? allTuitionRows : allTuitionRows.slice(0, 12)),
    [allTuitionRows, showAllTuitionRows]
  );

  const missingFeeCount = useMemo(
    () => allTuitionRows.filter((r) => !r.hasValidFee).length,
    [allTuitionRows]
  );

  // Re-run staggered scroll reveal when data loads or filter / View All changes
  const revealDepsKey = `${loading}-${publishedCourses.length}-${selectedLevel}-${selectedField}-${showAllExplorer}-${showAllTuitionRows}`;
  useStaggeredReveal(pageRef, reducedMotion, revealDepsKey);

  const handleNav = (e, href) => {
    if (onNavigate && href && !href.startsWith('http')) {
      e.preventDefault();
      onNavigate(href);
    }
  };

  const explorerCatalogHref =
    selectedField !== 'All' || selectedLevel !== 'All'
      ? `/courses?${new URLSearchParams({
          ...(selectedField !== 'All' ? { field: selectedField } : {}),
          ...(selectedLevel !== 'All' ? { programmeLevel: selectedLevel } : {}),
        }).toString()}`
      : '/courses';

  return (
    <div ref={pageRef} className="sp-exp-page">
      <Header alwaysSolid />

      <main id="main-content" className="sp-exp-main">
        {/* 1. HERO */}
        <section className="sp-exp-hero" aria-labelledby="explore-hero-title">
          <div className="sp-exp-glow sp-exp-glow--1" aria-hidden="true" />
          <div className="sp-exp-glow sp-exp-glow--2" aria-hidden="true" />

          <div className="sp-exp-container">
            <div className="sp-exp-hero-grid">
              <div className="sp-exp-reveal is-visible">
                <div className="sp-exp-eyebrow">
                  <span className="sp-exp-eyebrow-dot" aria-hidden="true" />
                  <span>{EXPLORE_HERO.eyebrow}</span>
                </div>
                <h1 id="explore-hero-title" className="sp-exp-hero-title">
                  {EXPLORE_HERO.title}
                </h1>
                <p className="sp-exp-hero-subtitle">{EXPLORE_HERO.subtitle}</p>
                <div className="sp-exp-hero-actions">
                  <Link
                    to={EXPLORE_HERO.primaryCta.href}
                    className="sp-exp-btn sp-exp-btn--orange sp-exp-btn--shine"
                    onClick={(e) => handleNav(e, EXPLORE_HERO.primaryCta.href)}
                  >
                    <span>{EXPLORE_HERO.primaryCta.label}</span>
                    <ArrowRightIcon />
                  </Link>
                  <Link
                    to={EXPLORE_HERO.secondaryCta.href}
                    className="sp-exp-btn sp-exp-btn--secondary"
                    onClick={(e) => handleNav(e, EXPLORE_HERO.secondaryCta.href)}
                  >
                    {EXPLORE_HERO.secondaryCta.label}
                  </Link>
                </div>
              </div>

              {/* Rotating orbit graphic with floating tags (hidden below 700px) */}
              <div className="sp-exp-orbit-wrap" aria-hidden="true">
                <div className="sp-exp-orbit-ring sp-exp-orbit-ring--outer" />
                <div className="sp-exp-orbit-ring sp-exp-orbit-ring--inner" />
                <div className="sp-exp-orbit-core">
                  <span className="sp-exp-orbit-core-num">
                    <CountUpNumber
                      value={publishedCourses.length}
                      active={heroStatsInView}
                      reducedMotion={reducedMotion}
                    />
                  </span>
                  <span className="sp-exp-orbit-core-lbl">100% Online</span>
                </div>
                {orbitTags.map((tag, idx) => (
                  <span
                    key={tag}
                    className={`sp-exp-orbit-tag sp-exp-orbit-tag--${idx + 1}`}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Four Stat Cards */}
            <div
              ref={heroStatsRef}
              className="sp-exp-stats-row"
              aria-label="Published Catalogue Summary"
            >
              <div
                className="sp-exp-stat-card sp-exp-spotlight-card sp-exp-reveal"
                style={{ '--stagger': 0 }}
                onPointerMove={cardSpotlight.onPointerMove}
                onPointerLeave={cardSpotlight.onPointerLeave}
              >
                <div className="sp-exp-stat-val">
                  <CountUpNumber
                    value={publishedCourses.length}
                    active={heroStatsInView}
                    reducedMotion={reducedMotion}
                  />
                </div>
                <div className="sp-exp-stat-lbl">Published Programmes</div>
              </div>

              <div
                className="sp-exp-stat-card sp-exp-spotlight-card sp-exp-reveal"
                style={{ '--stagger': 1 }}
                onPointerMove={cardSpotlight.onPointerMove}
                onPointerLeave={cardSpotlight.onPointerLeave}
              >
                <div className="sp-exp-stat-val">
                  <CountUpNumber
                    value={academicFieldCards.length}
                    active={heroStatsInView}
                    reducedMotion={reducedMotion}
                  />
                </div>
                <div className="sp-exp-stat-lbl">Academic Disciplines</div>
              </div>

              <div
                className="sp-exp-stat-card sp-exp-spotlight-card sp-exp-reveal"
                style={{ '--stagger': 2 }}
                onPointerMove={cardSpotlight.onPointerMove}
                onPointerLeave={cardSpotlight.onPointerLeave}
              >
                <div className="sp-exp-stat-val">
                  <CountUpNumber
                    value={activeLevelCount}
                    active={heroStatsInView}
                    reducedMotion={reducedMotion}
                  />
                </div>
                <div className="sp-exp-stat-lbl">Qualification Levels</div>
              </div>

              <div
                className="sp-exp-stat-card sp-exp-spotlight-card sp-exp-reveal"
                style={{ '--stagger': 3 }}
                onPointerMove={cardSpotlight.onPointerMove}
                onPointerLeave={cardSpotlight.onPointerLeave}
              >
                <div className="sp-exp-stat-val">
                  <CountUpNumber
                    value={(catalogMetadata.universities || []).length}
                    active={heroStatsInView}
                    reducedMotion={reducedMotion}
                  />
                </div>
                <div className="sp-exp-stat-lbl">Offering Institutions</div>
              </div>
            </div>
          </div>
        </section>

        {/* Global Data Loading / Error Banner */}
        {loading && publishedCourses.length === 0 && (
          <section className="sp-exp-section" aria-live="polite" aria-busy="true">
            <div className="sp-exp-container">
              <div className="sp-exp-state-box">
                <div className="sp-exp-spinner" aria-hidden="true" />
                <div>
                  <h2 className="sp-exp-state-title">Loading published programmes…</h2>
                  <p className="sp-exp-state-desc">
                    Fetching live programme counts, disciplines, and tuition schedules.
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {error && publishedCourses.length === 0 && (
          <section className="sp-exp-section" role="alert">
            <div className="sp-exp-container">
              <div className="sp-exp-state-box sp-exp-state-box--error">
                <div>
                  <h2 className="sp-exp-state-title">Unable to load programmes</h2>
                  <p className="sp-exp-state-desc">{error}</p>
                </div>
                <button
                  type="button"
                  className="sp-exp-btn sp-exp-btn--orange sp-exp-btn--shine"
                  onClick={refresh}
                >
                  Retry
                </button>
              </div>
            </div>
          </section>
        )}

        {/* 2. DISCIPLINE CARDS WITH COLOURED TOP BORDERS */}
        <section id="academic-fields" className="sp-exp-section" aria-labelledby="fields-heading">
          <div className="sp-exp-container">
            <div className="sp-exp-sec-head sp-exp-reveal">
              <div className="sp-exp-sec-head-copy">
                <div className="sp-exp-eyebrow">
                  <span className="sp-exp-eyebrow-dot" aria-hidden="true" />
                  <span>Academic Disciplines</span>
                </div>
                <h2 id="fields-heading" className="sp-exp-sec-title">
                  Explore disciplines across the published catalogue
                </h2>
                <p className="sp-exp-sec-sub">
                  Every academic discipline below reflects active 100% online programmes currently
                  published on SkillsPath.
                </p>
              </div>
              <Link
                to="/courses"
                className="sp-exp-btn sp-exp-btn--secondary"
                onClick={(e) => handleNav(e, '/courses')}
              >
                <span>View All Programmes</span>
                <ArrowRightIcon />
              </Link>
            </div>

            {!loading && !error && academicFieldCards.length === 0 ? (
              <div className="sp-exp-empty-state" role="status">
                <p>No published academic disciplines are currently available.</p>
              </div>
            ) : (
              <div className="sp-exp-fields-grid">
                {academicFieldCards.map((field, index) => (
                  <Link
                    key={field.name}
                    to={field.href}
                    className="sp-exp-field-card sp-exp-spotlight-card sp-exp-reveal"
                    style={{ '--card-accent': field.accent, '--stagger': index % 6 }}
                    onPointerMove={cardSpotlight.onPointerMove}
                    onPointerLeave={cardSpotlight.onPointerLeave}
                    onClick={(e) => handleNav(e, field.href)}
                  >
                    <div className="sp-exp-field-top">
                      <h3 className="sp-exp-field-title">{field.name}</h3>
                      <span className="sp-exp-level-count">
                        {field.count} {field.count === 1 ? 'programme' : 'programmes'}
                      </span>
                    </div>
                    <p className="sp-exp-field-meta">{field.levels.join(' · ')}</p>
                    <div className="sp-exp-field-foot">
                      <span>
                        {field.institutionCount}{' '}
                        {field.institutionCount === 1 ? 'institution' : 'institutions'}
                      </span>
                      <span className="sp-exp-field-cta">Browse discipline →</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 3. FOUR QUALIFICATION LEVEL CARDS WITH PROGRESS BARS */}
        <section
          id="pathways"
          ref={levelsSectionRef}
          className="sp-exp-section sp-exp-section--tinted"
          aria-labelledby="pathways-heading"
        >
          <div className="sp-exp-container">
            <div className="sp-exp-sec-head sp-exp-reveal">
              <div className="sp-exp-sec-head-copy">
                <div className="sp-exp-eyebrow">
                  <span className="sp-exp-eyebrow-dot" aria-hidden="true" />
                  <span>Qualification Levels</span>
                </div>
                <h2 id="pathways-heading" className="sp-exp-sec-title">
                  Choose the qualification level that fits your goal
                </h2>
                <p className="sp-exp-sec-sub">
                  Compare UG, PG, Diploma, and Certificate pathways, programme counts, catalogue
                  share, and typical study durations.
                </p>
              </div>
            </div>

            <div className="sp-exp-levels-grid">
              {fourLevelCards.map((item, idx) => (
                <Link
                  key={item.level}
                  to={item.href}
                  className="sp-exp-level-card sp-exp-spotlight-card sp-exp-reveal"
                  style={{ '--card-accent': item.accent, '--stagger': idx }}
                  onPointerMove={cardSpotlight.onPointerMove}
                  onPointerLeave={cardSpotlight.onPointerLeave}
                  onClick={(e) => handleNav(e, item.href)}
                >
                  <div>
                    <div className="sp-exp-level-top">
                      <span className="sp-exp-level-pill">{item.level}</span>
                      <span className="sp-exp-level-count">
                        <CountUpNumber
                          value={item.count}
                          active={levelsInView}
                          reducedMotion={reducedMotion}
                        />{' '}
                        {item.count === 1 ? 'programme' : 'programmes'}
                      </span>
                    </div>
                    <h3 className="sp-exp-level-title">{item.title}</h3>
                    {item.includedLabels && (
                      <p className="sp-exp-level-included">{item.includedLabels}</p>
                    )}
                    <p className="sp-exp-level-desc">{item.summary}</p>
                  </div>

                  <div className="sp-exp-level-bottom">
                    <div className="sp-exp-progress-meta">
                      <span>Share of catalogue</span>
                      <span>{item.sharePct}%</span>
                    </div>
                    <div
                      className="sp-exp-level-bar-track"
                      role="progressbar"
                      aria-valuenow={item.sharePct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${item.level} catalogue share`}
                    >
                      <div
                        className={`sp-exp-level-bar-fill${levelsInView ? ' is-filled' : ''}`}
                        style={{ '--bar-width': `${item.sharePct}%` }}
                      />
                    </div>
                    <div className="sp-exp-level-meta">
                      <span>{item.durationLabel}</span>
                      <span>Explore {item.level} →</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* 4. PROGRAMME FINDER */}
        <section id="programme-explorer" className="sp-exp-section" aria-labelledby="explorer-heading">
          <div className="sp-exp-container">
            <div className="sp-exp-sec-head sp-exp-reveal">
              <div className="sp-exp-sec-head-copy">
                <div className="sp-exp-eyebrow">
                  <span className="sp-exp-eyebrow-dot" aria-hidden="true" />
                  <span>Programme Finder</span>
                </div>
                <h2 id="explorer-heading" className="sp-exp-sec-title">
                  Explore 100% online programmes across levels &amp; fields
                </h2>
                <p className="sp-exp-sec-sub">
                  Filter published programmes by qualification level or academic field, or view all{' '}
                  {allMatchingExplorerCourses.length} matching offerings right here.
                </p>
              </div>
              <div className="sp-exp-sec-actions">
                {allMatchingExplorerCourses.length > 9 && (
                  <button
                    type="button"
                    className="sp-exp-btn sp-exp-btn--orange sp-exp-btn--shine"
                    onClick={() => setShowAllExplorer((v) => !v)}
                  >
                    <span>
                      {showAllExplorer
                        ? 'Show Fewer'
                        : `View all (${allMatchingExplorerCourses.length})`}
                    </span>
                    <ArrowRightIcon />
                  </button>
                )}
                <Link
                  to={explorerCatalogHref}
                  className="sp-exp-btn sp-exp-btn--secondary"
                  onClick={(e) => handleNav(e, explorerCatalogHref)}
                >
                  <span>Open Catalogue</span>
                  <ArrowRightIcon />
                </Link>
              </div>
            </div>

            <div className="sp-exp-filter-bar sp-exp-reveal">
              <div className="sp-exp-filter-group">
                <span className="sp-exp-filter-label">Qualification Level:</span>
                <div
                  className="sp-exp-pills"
                  role="tablist"
                  aria-label="Filter by qualification level"
                >
                  {['All', ...CORE_LEVELS].map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      role="tab"
                      aria-selected={selectedLevel === lvl}
                      className={`sp-exp-pill${selectedLevel === lvl ? ' is-active' : ''}`}
                      onClick={() => {
                        setSelectedLevel(lvl);
                        setShowAllExplorer(false);
                      }}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sp-exp-filter-group">
                <label className="sp-exp-currency-select">
                  <span>Academic Field:</span>
                  <select
                    className="sp-exp-select"
                    value={selectedField}
                    onChange={(e) => {
                      setSelectedField(e.target.value);
                      setShowAllExplorer(false);
                    }}
                    aria-label="Filter programmes by academic field"
                  >
                    {fieldOptions.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            {displayedExplorerCourses.length === 0 ? (
              <div className="sp-exp-empty-state" role="status">
                <p>
                  No published programmes match the selected combination of{' '}
                  <strong>{selectedLevel}</strong> and <strong>{selectedField}</strong>.
                </p>
                <button
                  type="button"
                  className="sp-exp-btn sp-exp-btn--secondary"
                  onClick={() => {
                    setSelectedField('All');
                    setSelectedLevel('All');
                    setShowAllExplorer(false);
                  }}
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <>
                <div className="sp-exp-courses-grid">
                  {displayedExplorerCourses.map((course, idx) => {
                    const pricing = coursesService.getCoursePriceForCountry(course, countryCode);
                    const hasFee = Boolean(pricing?.feeAvailable && Number(pricing?.totalFee) > 0);
                    const courseHref = `/courses/${course.slug}`;
                    return (
                      <article
                        key={course.id}
                        className="sp-exp-course-card sp-exp-spotlight-card sp-exp-reveal"
                        style={{ '--stagger': idx % 6 }}
                        onPointerMove={programmeCardEffects.onPointerMove}
                        onPointerLeave={programmeCardEffects.onPointerLeave}
                        onClick={(e) =>
                          navigateFromCardClick(e, onNavigate || navigate, courseHref)
                        }
                      >
                        <div className="sp-exp-course-band" aria-hidden="true" />
                        <div className="sp-exp-course-body">
                          <div className="sp-exp-course-badges">
                            <span className="sp-exp-badge">
                              {course.degree ||
                                course.programme ||
                                course.level ||
                                course.programmeLevel}
                            </span>
                            <span className="sp-exp-badge sp-exp-badge--outline">
                              {course.field || course.academicStream}
                            </span>
                          </div>
                          <h3 className="sp-exp-course-title">{course.title}</h3>
                          <p className="sp-exp-course-inst">{course.university}</p>
                          <p className="sp-exp-course-tagline">{course.tagline}</p>
                        </div>
                        <div className="sp-exp-course-foot">
                          <div>
                            <span className="sp-exp-course-price">
                              {hasFee
                                ? formatCurrencyAmount(pricing.totalFee, pricing.currency)
                                : 'Fee unavailable'}
                            </span>
                            <span className="sp-exp-course-dur">
                              {course.months} months · 100% Online
                            </span>
                          </div>
                          <Link
                            to={courseHref}
                            className="sp-exp-course-link"
                            onClick={(e) => handleNav(e, courseHref)}
                          >
                            View Programme →
                          </Link>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {allMatchingExplorerCourses.length > 9 && (
                  <div className="sp-exp-center-action">
                    <button
                      type="button"
                      className="sp-exp-btn sp-exp-btn--secondary"
                      onClick={() => setShowAllExplorer((v) => !v)}
                    >
                      {showAllExplorer
                        ? 'Show Fewer Programmes'
                        : `View all ${allMatchingExplorerCourses.length} matching programmes`}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </section>

        {/* 5. CURRICULUM BANNER */}
        <section
          id="curriculum-info"
          className="sp-exp-section sp-exp-section--cream"
          aria-labelledby="curriculum-heading"
        >
          <div className="sp-exp-container">
            <div
              className="sp-exp-curriculum-card sp-exp-spotlight-card sp-exp-reveal"
              onPointerMove={cardSpotlight.onPointerMove}
              onPointerLeave={cardSpotlight.onPointerLeave}
            >
              <div>
                <div className="sp-exp-eyebrow">
                  <span className="sp-exp-eyebrow-dot" aria-hidden="true" />
                  <span>{EXPLORE_CURRICULUM_INFO.eyebrow}</span>
                </div>
                <h2 id="curriculum-heading" className="sp-exp-sec-title">
                  {EXPLORE_CURRICULUM_INFO.title}
                </h2>
                <p className="sp-exp-sec-sub" style={{ maxWidth: '68ch' }}>
                  {coursesWithVerifiedCurriculum.length > 0
                    ? `Curriculum details are published for ${coursesWithVerifiedCurriculum.length} of ${publishedCourses.length} programmes. Select any programme to inspect its module structure.`
                    : EXPLORE_CURRICULUM_INFO.summary}
                </p>
              </div>
              <Link
                to={EXPLORE_CURRICULUM_INFO.ctaHref}
                className="sp-exp-btn sp-exp-btn--orange sp-exp-btn--shine"
                onClick={(e) => handleNav(e, EXPLORE_CURRICULUM_INFO.ctaHref)}
              >
                <span>{EXPLORE_CURRICULUM_INFO.ctaLabel}</span>
                <ArrowRightIcon />
              </Link>
            </div>
          </div>
        </section>

        {/* 6. TUITION TABLE (SCROLLS SIDEWAYS ON SMALL SCREENS) */}
        <section id="tuition" className="sp-exp-section" aria-labelledby="tuition-heading">
          <div className="sp-exp-container">
            <div className="sp-exp-sec-head sp-exp-reveal">
              <div className="sp-exp-sec-head-copy">
                <div className="sp-exp-eyebrow">
                  <span className="sp-exp-eyebrow-dot" aria-hidden="true" />
                  <span>Tuition &amp; Fees</span>
                </div>
                <h2 id="tuition-heading" className="sp-exp-sec-title">
                  Published tuition across all qualification levels
                </h2>
                <p className="sp-exp-sec-sub">
                  Compare published total tuition fees across all eligible programmes in your
                  selected currency. Fees are never estimated or fabricated when unavailable.
                </p>
              </div>
              <Link
                to="/fees"
                className="sp-exp-btn sp-exp-btn--secondary"
                onClick={(e) => handleNav(e, '/fees')}
              >
                <span>Open Full Fee Schedule</span>
                <ArrowRightIcon />
              </Link>
            </div>

            <div className="sp-exp-tuition-controls sp-exp-reveal">
              <div className="sp-exp-pills" style={{ marginBottom: 0 }}>
                {['All', ...CORE_LEVELS].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    className={`sp-exp-pill${tuitionLevelFilter === lvl ? ' is-active' : ''}`}
                    onClick={() => {
                      setTuitionLevelFilter(lvl);
                      setShowAllTuitionRows(false);
                    }}
                  >
                    {lvl}
                  </button>
                ))}
              </div>

              <div className="sp-exp-tuition-selects">
                <label className="sp-exp-currency-select">
                  <span>Field:</span>
                  <select
                    className="sp-exp-select"
                    value={tuitionFieldFilter}
                    onChange={(e) => {
                      setTuitionFieldFilter(e.target.value);
                      setShowAllTuitionRows(false);
                    }}
                    aria-label="Filter tuition table by academic field"
                  >
                    {fieldOptions.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="sp-exp-currency-select">
                  <span>Currency:</span>
                  <select
                    className="sp-exp-select"
                    value={activeCurrencyCountry?.currency || currencyCode}
                    onChange={(e) => setCurrency(e.target.value)}
                    aria-label="Select display currency"
                  >
                    {supportedCountries.map((c) => (
                      <option key={c.currency} value={c.currency}>
                        {c.currency} ({c.name})
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            <div className="sp-exp-table-wrap sp-exp-reveal">
              <table className="sp-exp-table">
                <thead>
                  <tr>
                    <th scope="col">Programme</th>
                    <th scope="col">Qualification Level</th>
                    <th scope="col">Academic Field</th>
                    <th scope="col">Duration</th>
                    <th scope="col">Published Tuition ({currencyCode})</th>
                    <th scope="col">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleTuitionRows.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: '24px' }}>
                        No published programmes match the selected tuition filters.
                      </td>
                    </tr>
                  ) : (
                    visibleTuitionRows.map((row) => (
                      <tr key={row.id}>
                        <td className="sp-exp-table-prog">{row.title}</td>
                        <td>{row.qualification}</td>
                        <td>{row.field}</td>
                        <td>{row.months} months</td>
                        <td className="sp-exp-table-fee">
                          {row.hasValidFee ? (
                            formatCurrencyAmount(row.totalFee, row.currency)
                          ) : (
                            <span className="sp-exp-fee-missing">Fee unavailable</span>
                          )}
                        </td>
                        <td>
                          <Link
                            to={`/courses/${row.slug}`}
                            className="sp-exp-course-link"
                            onClick={(e) => handleNav(e, `/courses/${row.slug}`)}
                          >
                            View Details →
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {allTuitionRows.length > 12 && (
              <div className="sp-exp-center-action">
                <button
                  type="button"
                  className="sp-exp-btn sp-exp-btn--secondary"
                  onClick={() => setShowAllTuitionRows((v) => !v)}
                >
                  {showAllTuitionRows
                    ? 'Show Fewer Programmes'
                    : `Show All ${allTuitionRows.length} Programmes`}
                </button>
              </div>
            )}

            <div className="sp-exp-tuition-note">
              <span>
                {getFeeListNotice(currencyCode)}
                {missingFeeCount > 0
                  ? ` (${missingFeeCount} ${missingFeeCount === 1 ? 'programme has' : 'programmes have'} unavailable fee data in this currency.)`
                  : ''}
              </span>
              <Link
                to="/fees"
                className="sp-exp-course-link"
                onClick={(e) => handleNav(e, '/fees')}
              >
                Compare all {publishedCourses.length} programmes on Fees →
              </Link>
            </div>
          </div>
        </section>

        {/* 7. SEVEN-STEP ADMISSION JOURNEY */}
        <section
          id="admission-journey"
          className="sp-exp-section sp-exp-section--dark"
          aria-labelledby="journey-heading"
        >
          <div className="sp-exp-container">
            <div className="sp-exp-sec-head sp-exp-reveal">
              <div className="sp-exp-sec-head-copy">
                <div className="sp-exp-eyebrow">
                  <span className="sp-exp-eyebrow-dot" aria-hidden="true" />
                  <span>Admission Journey</span>
                </div>
                <h2 id="journey-heading" className="sp-exp-sec-title">
                  From discovery to confirmed enrolment and My Learning
                </h2>
                <p className="sp-exp-sec-sub">
                  Every SkillsPath application follows a structured 7-step online workflow with
                  verified payment and enrolment confirmation before My Learning access begins.
                </p>
              </div>
            </div>

            <div className="sp-exp-journey-wrap">
              <div className="sp-exp-journey-line" aria-hidden="true" />
              <ol className="sp-exp-journey-grid">
                {ADMISSION_JOURNEY_STEPS.map((item, idx) => (
                  <li
                    key={item.id}
                    className="sp-exp-journey-card sp-exp-spotlight-card sp-exp-reveal"
                    style={{ '--stagger': idx % 4 }}
                    onPointerMove={cardSpotlight.onPointerMove}
                    onPointerLeave={cardSpotlight.onPointerLeave}
                  >
                    <div>
                      <span className="sp-exp-step-num">{item.step}</span>
                      <h3 className="sp-exp-journey-title">{item.title}</h3>
                      <p className="sp-exp-journey-desc">{item.description}</p>
                    </div>
                    <Link
                      to={item.linkHref}
                      className="sp-exp-journey-link"
                      onClick={(e) => handleNav(e, item.linkHref)}
                    >
                      {item.linkLabel} →
                    </Link>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* 8. THREE INFORMATION CARDS */}
        <section
          id="next-steps"
          className="sp-exp-section sp-exp-section--tinted"
          aria-labelledby="trust-heading"
        >
          <div className="sp-exp-container">
            <div className="sp-exp-sec-head sp-exp-reveal">
              <div className="sp-exp-sec-head-copy">
                <div className="sp-exp-eyebrow">
                  <span className="sp-exp-eyebrow-dot" aria-hidden="true" />
                  <span>Transparency &amp; Support</span>
                </div>
                <h2 id="trust-heading" className="sp-exp-sec-title">
                  Clear information at every step
                </h2>
              </div>
            </div>

            <div className="sp-exp-trust-grid">
              {EXPLORE_TRUST_PILLARS.map((pillar, idx) => (
                <article
                  key={pillar.id}
                  className="sp-exp-trust-card sp-exp-spotlight-card sp-exp-reveal"
                  style={{ '--stagger': idx }}
                  onPointerMove={cardSpotlight.onPointerMove}
                  onPointerLeave={cardSpotlight.onPointerLeave}
                >
                  <div>
                    <h3 className="sp-exp-trust-title">{pillar.title}</h3>
                    <p className="sp-exp-trust-desc">{pillar.description}</p>
                  </div>
                  <Link
                    to={pillar.href}
                    className="sp-exp-step-link"
                    onClick={(e) => handleNav(e, pillar.href)}
                  >
                    {pillar.linkLabel} →
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 9. CLOSING NAVY CALL-TO-ACTION BANNER */}
        <section className="sp-exp-section sp-exp-section--closing" aria-labelledby="closing-cta-title">
          <div className="sp-exp-container">
            <div className="sp-exp-cta-banner sp-exp-reveal">
              <div className="sp-exp-cta-glow" aria-hidden="true" />
              <div className="sp-exp-cta-copy">
                <span className="sp-exp-cta-eyebrow">{EXPLORE_CLOSING_CTA.eyebrow}</span>
                <h2 id="closing-cta-title">{EXPLORE_CLOSING_CTA.title}</h2>
                <p>{EXPLORE_CLOSING_CTA.subtitle}</p>
              </div>
              <div className="sp-exp-hero-actions">
                <Link
                  to={EXPLORE_CLOSING_CTA.primaryCta.href}
                  className="sp-exp-btn sp-exp-btn--orange sp-exp-btn--shine"
                  onClick={(e) => handleNav(e, EXPLORE_CLOSING_CTA.primaryCta.href)}
                >
                  <span>{EXPLORE_CLOSING_CTA.primaryCta.label}</span>
                  <ArrowRightIcon />
                </Link>
                <Link
                  to={EXPLORE_CLOSING_CTA.secondaryCta.href}
                  className="sp-exp-btn sp-exp-btn--ghost-light"
                  onClick={(e) => handleNav(e, EXPLORE_CLOSING_CTA.secondaryCta.href)}
                >
                  {EXPLORE_CLOSING_CTA.secondaryCta.label}
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer variant="navy" onNavigate={onNavigate} />
    </div>
  );
}
