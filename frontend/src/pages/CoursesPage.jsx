import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import CourseCompareModal from '../components/programs/CourseCompareModal';
import { InnerPageBanner, OrangeCtaStrip } from '../components/InnerPageParts';
import { usePlatform } from '../context/PlatformContext';
import { fetchCoursesCatalog } from '../api/backendApi';
import { formatCurrencyAmount } from '../services/countryCurrencyService';
import { getFeeListNotice } from '../data/fees.config';
import { coursesService } from '../services/domainServices';
import { useCourseActions } from '../hooks/useCourseActions';
import { PROGRAM_FIELDS, PROGRAM_UNIVERSITIES, TAG_RANK } from '../data/programs';
import '../styles/innerPages.css';

const SORT_OPTIONS = [
  { value: 'popular', label: 'Most popular' },
  { value: 'fee-asc', label: 'Fee: low to high' },
  { value: 'fee-desc', label: 'Fee: high to low' },
  { value: 'duration-asc', label: 'Shortest duration' },
];

const SPECIALIZATION_GRADIENT = {
  Management: 'linear-gradient(135deg, #5b3df5 0%, #2d1a8a 100%)',
  'Analytics & AI': 'linear-gradient(135deg, #9d4edd 0%, #5b3df5 100%)',
  Technology: 'linear-gradient(135deg, #22c1ae 0%, #0fa08e 100%)',
  Finance: 'linear-gradient(135deg, #3b8bf5 0%, #2d1a8a 100%)',
  Marketing: 'linear-gradient(135deg, #f0568a 0%, #c82e66 100%)',
};

export default function CoursesPage() {
  const { countryCode, currencyCode } = usePlatform();
  const [searchParams, setSearchParams] = useSearchParams();

  const localCatalogCourses = coursesService.listCourses();
  const [apiCourses, setApiCourses] = useState(null);

  useEffect(() => {
    let cancelled = false;
    fetchCoursesCatalog().then((res) => {
      if (!cancelled && res.ok && Array.isArray(res.courses) && res.courses.length > 0) {
        setApiCourses(res.courses);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const catalogCourses = useMemo(() => {
    if (!apiCourses || apiCourses.length === 0) return localCatalogCourses;
    const bySlug = new Map(localCatalogCourses.map((c) => [c.slug, c]));
    return apiCourses.map((remote) => {
      const local = bySlug.get(remote.slug) || {};
      return {
        ...local,
        ...remote,
        fee: Number(remote.feeInr ?? local.fee ?? 0),
        months: Number(remote.months ?? local.months ?? 12),
      };
    });
  }, [apiCourses, localCatalogCourses]);

  const [search, setSearch] = useState(() => searchParams.get('q') || '');
  const [degreeFilter, setDegreeFilter] = useState(() => {
    const param = searchParams.get('degree');
    return param === 'MBA' || param === 'Diploma' ? param : 'All';
  });
  const [selectedFields, setSelectedFields] = useState(() => {
    const param = searchParams.get('field');
    return param && PROGRAM_FIELDS.includes(param) ? [param] : [];
  });
  const [hybridOnly, setHybridOnly] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const [sortBy, setSortBy] = useState('popular');
  const [isCompareOpen, setIsCompareOpen] = useState(false);

  const {
    wishlistIds,
    compareIds,
    compareNotice,
    isWishlisted,
    isCompared,
    toggleWishlist,
    toggleCompare,
    removeCompare,
    clearCompare,
    dismissCompareNotice,
  } = useCourseActions();

  const urlQuery = searchParams.get('q') || '';
  useEffect(() => {
    setSearch((prev) => (prev !== urlQuery ? urlQuery : prev));
  }, [urlQuery]);

  useEffect(() => {
    const next = new URLSearchParams();
    if (search.trim()) next.set('q', search.trim());
    if (degreeFilter !== 'All') next.set('degree', degreeFilter);
    if (selectedFields.length === 1) next.set('field', selectedFields[0]);
    setSearchParams(next, { replace: true });
  }, [search, degreeFilter, selectedFields, setSearchParams]);

  const toggleField = (field) => {
    setSelectedFields((prev) =>
      prev.includes(field) ? prev.filter((item) => item !== field) : [...prev, field]
    );
  };

  const resetAllFilters = () => {
    setSearch('');
    setDegreeFilter('All');
    setSelectedFields([]);
    setHybridOnly(false);
    setSavedOnly(false);
    setSortBy('popular');
  };

  const filteredCourses = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = catalogCourses.filter((course) => {
      if (degreeFilter !== 'All' && course.level !== degreeFilter) return false;
      if (selectedFields.length > 0 && !selectedFields.includes(course.field)) return false;
      if (hybridOnly && !course.hybrid) return false;
      if (savedOnly && !wishlistIds.includes(course.id)) return false;
      if (q) {
        const blob = `${course.title} ${course.university} ${course.field} ${course.tagline}`.toLowerCase();
        if (!blob.includes(q)) return false;
      }
      return true;
    });

    const getFee = (c) => coursesService.getCoursePriceForCountry(c, countryCode).totalFee;

    return [...list].sort((a, b) => {
      if (sortBy === 'fee-asc') return getFee(a) - getFee(b);
      if (sortBy === 'fee-desc') return getFee(b) - getFee(a);
      if (sortBy === 'duration-asc') return a.months - b.months || getFee(a) - getFee(b);
      const rankA = TAG_RANK[a.tag] ?? 9;
      const rankB = TAG_RANK[b.tag] ?? 9;
      return rankA - rankB || a.id - b.id;
    });
  }, [
    catalogCourses,
    countryCode,
    degreeFilter,
    hybridOnly,
    savedOnly,
    search,
    selectedFields,
    sortBy,
    wishlistIds,
  ]);

  const compareCourses = useMemo(
    () =>
      compareIds
        .map((id) => catalogCourses.find((course) => course.id === id))
        .filter(Boolean),
    [catalogCourses, compareIds]
  );

  const hasActiveFilters =
    Boolean(search.trim()) ||
    degreeFilter !== 'All' ||
    selectedFields.length > 0 ||
    hybridOnly ||
    savedOnly;

  return (
    <div className="sp-shell sp-ip-root">
      <Header alwaysSolid />

      <main id="main-content" className="sp-ip-enter">
        <InnerPageBanner
          headingId="programs-banner-heading"
          breadcrumbs={[{ label: 'Our Programs' }]}
          title="Explore all MBA & Postgraduate Diploma courses"
          lead={`Browse ${catalogCourses.length} career-focused sample programmes from ${PROGRAM_UNIVERSITIES.length} partner institutions with transparent multi-currency tuition and 0% EMI plans.`}
          primaryCta={{ label: 'Filter programmes below', href: '#programs-catalog' }}
          secondaryCta={{ label: 'Talk to an advisor', to: '/contact' }}
        />

        {/* Section 1 (White): Filter Chips + Responsive Course Card Grid */}
        <section id="programs-catalog" className="sp-ip-sec sp-ip-sec--white" aria-labelledby="catalog-h">
          <div className="sp-ip-container">
            <div className="sp-ip-sec-head">
              <div>
                <span className="sp-ip-eyebrow">Course Directory</span>
                <h2 id="catalog-h" className="sp-ip-h2">
                  Filter by degree, specialization &amp; study format
                </h2>
                <p className="sp-ip-sub">
                  Showing <strong>{filteredCourses.length}</strong> of{' '}
                  <strong>{catalogCourses.length}</strong> sample programmes.{' '}
                  {getFeeListNotice(currencyCode)}
                </p>
              </div>
              {hasActiveFilters && (
                <button
                  type="button"
                  className="sp-ip-btn sp-ip-btn--outline sp-ip-btn--sm"
                  onClick={resetAllFilters}
                >
                  <span>Clear all filters</span>
                  <span className="sp-ip-arrow" aria-hidden="true">
                    →
                  </span>
                </button>
              )}
            </div>

            {/* Filter Chips Panel */}
            <div className="sp-ip-filter-panel" role="region" aria-label="Course filters">
              <div className="sp-ip-filter-top">
                <div className="sp-ip-search-wrap">
                  <label htmlFor="sp-courses-search" className="sp-sr-only">
                    Search courses
                  </label>
                  <input
                    id="sp-courses-search"
                    type="search"
                    className="sp-ip-input"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search by course title, university, or skill..."
                  />
                </div>

                <div style={{ minWidth: 210 }}>
                  <label htmlFor="sp-courses-sort" className="sp-sr-only">
                    Sort programmes
                  </label>
                  <select
                    id="sp-courses-sort"
                    className="sp-ip-select"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                  >
                    {SORT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        Sort: {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="sp-ip-chips-row" role="group" aria-label="Degree type">
                {[
                  { key: 'All', label: 'All Degrees' },
                  { key: 'MBA', label: 'MBA Degrees' },
                  { key: 'Diploma', label: 'PG Diplomas' },
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    aria-pressed={degreeFilter === item.key}
                    className={`sp-ip-chip${degreeFilter === item.key ? ' is-active' : ''}`}
                    onClick={() => setDegreeFilter(item.key)}
                  >
                    {item.label}
                  </button>
                ))}

                <span style={{ color: 'var(--sp-ip-border)' }} aria-hidden="true">
                  |
                </span>

                {PROGRAM_FIELDS.map((field) => {
                  const active = selectedFields.includes(field);
                  return (
                    <button
                      key={field}
                      type="button"
                      aria-pressed={active}
                      className={`sp-ip-chip${active ? ' is-active' : ''}`}
                      onClick={() => toggleField(field)}
                    >
                      {field}
                    </button>
                  );
                })}

                <button
                  type="button"
                  aria-pressed={hybridOnly}
                  className={`sp-ip-chip${hybridOnly ? ' is-active' : ''}`}
                  onClick={() => setHybridOnly((v) => !v)}
                >
                  Hybrid Option
                </button>

                <button
                  type="button"
                  aria-pressed={savedOnly}
                  className={`sp-ip-chip${savedOnly ? ' is-active' : ''}`}
                  onClick={() => setSavedOnly((v) => !v)}
                >
                  Saved ({wishlistIds.length})
                </button>
              </div>
            </div>

            {compareNotice && (
              <div
                className="sp-ip-alert sp-ip-alert--err"
                role="status"
                style={{
                  marginBottom: 20,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <span>{compareNotice}</span>
                <button
                  type="button"
                  className="sp-ip-icon-btn"
                  onClick={dismissCompareNotice}
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* Responsive Course Card Grid */}
            {filteredCourses.length === 0 ? (
              <div className="sp-ip-card sp-ip-card--tint" style={{ textAlign: 'center', padding: 42 }}>
                <h3 style={{ margin: '0 0 8px', fontSize: '1.25rem', fontWeight: 800 }}>
                  No matching programmes found
                </h3>
                <p style={{ margin: '0 0 18px', color: 'var(--sp-ip-muted)' }}>
                  Try removing one or more filters or clearing your search term.
                </p>
                <button type="button" className="sp-ip-btn sp-ip-btn--primary" onClick={resetAllFilters}>
                  <span>Reset all filters</span>
                  <span className="sp-ip-arrow" aria-hidden="true">
                    →
                  </span>
                </button>
              </div>
            ) : (
              <div className="sp-ip-grid-3 sp-courses-list">
                {filteredCourses.map((course) => {
                  const pricing = coursesService.getCoursePriceForCountry(course, countryCode);
                  const saved = isWishlisted(course.id);
                  const compared = isCompared(course.id);

                  return (
                    <article key={course.id} className="sp-ip-card sp-ip-course-card sp-course-card">
                      <div>
                        <div className="sp-ip-course-head">
                          <div
                            className="sp-ip-course-icon"
                            style={{
                              background:
                                SPECIALIZATION_GRADIENT[course.field] ||
                                SPECIALIZATION_GRADIENT.Management,
                            }}
                            aria-hidden="true"
                          >
                            {course.field.slice(0, 2).toUpperCase()}
                          </div>

                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'flex-end' }}>
                            {course.tag && (
                              <span className="sp-ip-tag sp-ip-tag--pink">{course.tag}</span>
                            )}
                            <span className="sp-ip-tag sp-ip-tag--purple">{course.level}</span>
                          </div>
                        </div>

                        <p
                          style={{
                            margin: '14px 0 0',
                            fontSize: 13,
                            fontWeight: 700,
                            color: 'var(--sp-ip-purple)',
                          }}
                        >
                          {course.university}
                        </p>

                        <h3 className="sp-ip-course-title">
                          <Link to={`/courses/${course.slug}`}>{course.title}</Link>
                        </h3>

                        <p
                          style={{
                            margin: '0 0 12px',
                            fontSize: 14,
                            color: 'var(--sp-ip-muted)',
                            lineHeight: 1.55,
                          }}
                        >
                          {course.tagline}
                        </p>

                        <div className="sp-ip-course-meta">
                          <span>{course.field}</span>
                          <span>·</span>
                          <span>{course.months} months</span>
                          <span>·</span>
                          <span>{course.hybrid ? 'Online + Hybrid' : '100% Online'}</span>
                        </div>
                      </div>

                      <div className="sp-ip-course-footer">
                        <div className="sp-ip-fee-row">
                          <span className="sp-ip-fee-val">
                            {formatCurrencyAmount(pricing.totalFee, countryCode)}
                          </span>
                          <span className="sp-ip-tag sp-ip-tag--green">
                            0% EMI from {formatCurrencyAmount(pricing.monthlyEmi, countryCode)}/mo
                          </span>
                        </div>

                        <div className="sp-ip-card-actions">
                          <Link
                            to={`/courses/${course.slug}`}
                            className="sp-ip-btn sp-ip-btn--primary sp-ip-btn--sm"
                            style={{ flex: 1 }}
                          >
                            <span>View Details</span>
                            <span className="sp-ip-arrow" aria-hidden="true">
                              →
                            </span>
                          </Link>

                          <button
                            type="button"
                            className={`sp-ip-icon-btn${saved ? ' is-active' : ''}`}
                            aria-pressed={saved}
                            onClick={() => toggleWishlist(course.id)}
                          >
                            {saved ? 'Saved' : 'Save'}
                          </button>

                          <button
                            type="button"
                            className={`sp-ip-icon-btn${compared ? ' is-active' : ''}`}
                            aria-pressed={compared}
                            onClick={() => toggleCompare(course.id)}
                          >
                            {compared ? 'Comparing' : 'Compare'}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {compareCourses.length > 0 && (
            <div className="sp-ip-compare-tray" role="region" aria-label="Course comparison bar">
              <div>
                <strong>{compareCourses.length}/3 programmes selected for comparison:</strong>{' '}
                <span style={{ color: 'rgba(255,255,255,0.8)' }}>
                  {compareCourses.map((c) => c.title).join(' · ')}
                </span>
              </div>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="sp-ip-btn sp-ip-btn--light sp-ip-btn--sm"
                  onClick={() => setIsCompareOpen(true)}
                >
                  <span>Compare side by side</span>
                  <span className="sp-ip-arrow" aria-hidden="true">
                    →
                  </span>
                </button>
                <button
                  type="button"
                  className="sp-ip-btn sp-ip-btn--outline-light sp-ip-btn--sm"
                  onClick={clearCompare}
                >
                  <span>Clear</span>
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Section 2 (Lavender): Track Comparison & Verified Scope */}
        <section className="sp-ip-sec sp-ip-sec--lavender" aria-labelledby="tracks-overview-h">
          <div className="sp-ip-container">
            <div className="sp-ip-sec-head">
              <div>
                <span className="sp-ip-eyebrow">Study Formats</span>
                <h2 id="tracks-overview-h" className="sp-ip-h2">
                  Choose the depth and timeline that fits your goals
                </h2>
                <p className="sp-ip-sub">
                  Full Master&apos;s degrees build cross-functional leadership over 24 months, while
                  Postgraduate Diplomas build specialist depth in 9–12 months.
                </p>
              </div>
            </div>

            <div className="sp-ip-grid-3">
              <article className="sp-ip-card">
                <span className="sp-ip-tag sp-ip-tag--purple">Master&apos;s (MBA)</span>
                <h3 style={{ margin: '12px 0 8px', fontSize: '1.2rem', fontWeight: 800 }}>
                  6 MBA Specializations
                </h3>
                <p style={{ margin: 0, color: 'var(--sp-ip-muted)', fontSize: 14, lineHeight: 1.65 }}>
                  Four-semester leadership curriculum combining core business economics, functional
                  electives, mentor reviews, and capstone defence.
                </p>
              </article>

              <article className="sp-ip-card">
                <span className="sp-ip-tag sp-ip-tag--green">Postgraduate Diplomas</span>
                <h3 style={{ margin: '12px 0 8px', fontSize: '1.2rem', fontWeight: 800 }}>
                  4 Intensive PG Diplomas
                </h3>
                <p style={{ margin: 0, color: 'var(--sp-ip-muted)', fontSize: 14, lineHeight: 1.65 }}>
                  Focused 9–12 month applied credentials in Data Analytics, Financial Management,
                  Digital Marketing, and Cloud &amp; DevOps.
                </p>
              </article>

              <article className="sp-ip-card">
                <span className="sp-ip-tag sp-ip-tag--orange">Academic Metrics</span>
                <h3 style={{ margin: '12px 0 8px', fontSize: '1.2rem', fontWeight: 800 }}>
                  Partner Placement &amp; Completion Rates
                </h3>
                <p style={{ margin: 0, color: 'var(--sp-ip-muted)', fontSize: 14, lineHeight: 1.65 }}>
                  Historical cohort metrics: <span className="sp-ip-placeholder-val">[PLACEHOLDER]</span>{' '}
                  (unverified placement &amp; alumni salary statistics are not invented).
                </p>
              </article>
            </div>
          </div>
        </section>

        <OrangeCtaStrip
          title="Need help matching your experience to the right programme?"
          subtitle="Our admissions team can walk you through eligibility criteria, cohort schedules, and 0% EMI schedules."
          primaryCta={{ label: 'Speak with an advisor', to: '/contact' }}
          secondaryCta={{ label: 'Check eligibility guide', to: '/eligibility' }}
        />
      </main>

      <Footer variant="navy" />

      <CourseCompareModal
        isOpen={isCompareOpen}
        courses={compareCourses}
        onClose={() => setIsCompareOpen(false)}
        onRemove={removeCompare}
        onClearAll={() => {
          clearCompare();
          setIsCompareOpen(false);
        }}
      />
    </div>
  );
}
