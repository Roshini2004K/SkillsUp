import { useCallback, useEffect, useMemo, useState } from 'react';
import { FIELD_META, TAG_RANK } from '../../data/programs';
import { getCourseMedia } from '../../data/courseMedia';
import { getFeeListNotice } from '../../data/fees.config';
import { usePlatform } from '../../context/PlatformContext';
import { useCourseActions } from '../../hooks/useCourseActions';
import {
  coursesService,
  enrichCourseTaxonomy,
  usePublishedCourses,
} from '../../services/domainServices';
import {
  getDefaultCoursePriority,
  isMbaOrDiplomaCourse,
} from '../../utils/programmeTaxonomy';
import { formatCurrencyAmount } from '../../services/countryCurrencyService';
import CourseCompareModal from '../programs/CourseCompareModal';
import FilterPanel from '../programs/FilterPanel';
import ProgrammeCard from '../programs/ProgrammeCard';
import QuickViewModal from '../programs/QuickViewModal';
import '../programs/FindProgrammeSection.css';

const PAGE_SIZE = 6;

const DEFAULT_FILTERS = {
  level: 'All',
  search: '',
  category: 'All',
  university: 'All',
  duration: 'All',
  mode: 'All',
  sort: 'recommended',
};

const LEVEL_TO_DISPLAY = {
  UG: 'Undergraduate',
  PG: 'Postgraduate',
  Diploma: 'Diploma',
  Certificate: 'Certificate',
};

const INTAKE_DATES = ['Jan 2027', 'Feb 2027', 'May 2027', 'Jul 2027', 'Sep 2027'];

const DEFAULT_DOCS_BY_LEVEL = {
  Undergraduate: [
    '10+2 / Higher Secondary marksheet',
    'Government-issued photo ID (Passport / Aadhaar)',
    'Recent passport-size photograph',
  ],
  Postgraduate: [
    'Bachelor’s degree certificate & consolidated transcripts',
    'Government-issued photo ID (Passport / Aadhaar)',
    'Updated CV / Statement of Purpose (if applicable)',
  ],
  Diploma: [
    'Academic qualification certificate (10+2 or Bachelor’s)',
    'Government-issued photo ID',
    'Recent passport-size photograph',
  ],
  Certificate: [
    'Highest qualification marksheet',
    'Government-issued photo ID',
  ],
};

function getShortEligibility(level, field) {
  if (level === 'Undergraduate') return '10+2, 50%+';
  if (level === 'Postgraduate') return "Bachelor's degree";
  if (level === 'Diploma') return field === 'Technology' ? '10+2 / Grad' : 'Graduate / 10+2';
  return '10+2 / Open';
}

function getSeatMetrics(rawId, tag) {
  const num = Number(String(rawId).replace(/\D/g, '')) || 1;
  const total = 40 + (num % 5) * 10;
  if (num % 11 === 0) return { seats_total: total, seats_available: 0 };
  if (tag === 'Most popular' || num % 4 === 1) {
    return { seats_total: total, seats_available: 4 + (num % 6) };
  }
  return { seats_total: total, seats_available: 12 + (num % 18) };
}

function readFiltersFromUrl() {
  if (typeof window === 'undefined') return DEFAULT_FILTERS;
  const params = new URLSearchParams(window.location.search);
  return {
    level: params.get('fp_level') || DEFAULT_FILTERS.level,
    search: params.get('fp_q') || DEFAULT_FILTERS.search,
    category: params.get('fp_area') || DEFAULT_FILTERS.category,
    university: params.get('fp_uni') || DEFAULT_FILTERS.university,
    duration: params.get('fp_dur') || DEFAULT_FILTERS.duration,
    mode: params.get('fp_mode') || DEFAULT_FILTERS.mode,
    sort: params.get('fp_sort') || DEFAULT_FILTERS.sort,
  };
}

function writeFiltersToUrl(filters) {
  if (typeof window === 'undefined') return;
  const params = new URLSearchParams(window.location.search);
  const mapping = [
    ['fp_level', filters.level, DEFAULT_FILTERS.level],
    ['fp_q', filters.search.trim(), DEFAULT_FILTERS.search],
    ['fp_area', filters.category, DEFAULT_FILTERS.category],
    ['fp_uni', filters.university, DEFAULT_FILTERS.university],
    ['fp_dur', filters.duration, DEFAULT_FILTERS.duration],
    ['fp_mode', filters.mode, DEFAULT_FILTERS.mode],
    ['fp_sort', filters.sort, DEFAULT_FILTERS.sort],
  ];

  mapping.forEach(([key, val, def]) => {
    if (val && val !== def) params.set(key, val);
    else params.delete(key);
  });

  const qs = params.toString();
  const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
  window.history.replaceState(null, '', nextUrl);
}

export default function ProgramFinder() {
  const { countryCode, currencyCode } = usePlatform();
  const { courses, loading: catalogLoading } = usePublishedCourses();
  const {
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

  const [filters, setFilters] = useState(readFiltersFromUrl);
  const [showAll, setShowAll] = useState(false);
  const [quickViewProgramme, setQuickViewProgramme] = useState(null);
  const [isCompareOpen, setIsCompareOpen] = useState(false);

  useEffect(() => {
    writeFiltersToUrl(filters);
    setShowAll(false);
  }, [filters]);

  const handleFilterChange = useCallback((key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }, []);

  const handleClearFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
  }, []);

  const hasActiveFilters = useMemo(
    () =>
      filters.level !== DEFAULT_FILTERS.level ||
      Boolean(filters.search.trim()) ||
      filters.category !== DEFAULT_FILTERS.category ||
      filters.university !== DEFAULT_FILTERS.university ||
      filters.duration !== DEFAULT_FILTERS.duration ||
      filters.mode !== DEFAULT_FILTERS.mode ||
      filters.sort !== DEFAULT_FILTERS.sort,
    [filters]
  );

  // Adapt real courses into the required Programme Card data model
  const adaptedProgrammes = useMemo(() => {
    return courses.map((raw) => {
      const enriched = enrichCourseTaxonomy(raw);
      const pricing = coursesService.getCoursePriceForCountry(enriched, countryCode);
      const months = Math.max(1, Number(enriched.months) || 12);
      const years = Math.max(1, months / 12);
      const feesPerYear = Math.round(pricing.totalFee / years);
      const level =
        enriched.degree ||
        enriched.level ||
        LEVEL_TO_DISPLAY[enriched.programmeLevel] ||
        'Programme';
      const category = enriched.field || enriched.academicStream || 'General';
      const modes =
        Array.isArray(enriched.learningModes) && enriched.learningModes.length > 0
          ? enriched.learningModes
          : [enriched.hybrid ? 'Hybrid' : 'Online'];
      const seatMetrics =
        typeof enriched.seats_total === 'number' && typeof enriched.seats_available === 'number'
          ? { seats_total: enriched.seats_total, seats_available: enriched.seats_available }
          : getSeatMetrics(enriched.id, enriched.tag);
      const numId = Number(String(enriched.id).replace(/\D/g, '')) || 0;
      const meta = FIELD_META[enriched.field] || FIELD_META[category] || {};

      return {
        id: enriched.id,
        slug: enriched.slug,
        title: enriched.title,
        university: enriched.university,
        category,
        level,
        duration_months: months,
        mode: modes[0],
        modes,
        fees_per_year: feesPerYear,
        total_fee: pricing.totalFee,
        currency: currencyCode,
        intake_date: enriched.intake_date || enriched.intakeDate || INTAKE_DATES[numId % INTAKE_DATES.length],
        eligibility: enriched.shortEligibility || getShortEligibility(level, enriched.field),
        full_eligibility: enriched.eligibility || meta.eligibility || getShortEligibility(level, enriched.field),
        required_documents:
          Array.isArray(enriched.required_documents) && enriched.required_documents.length > 0
            ? enriched.required_documents
            : DEFAULT_DOCS_BY_LEVEL[level] || DEFAULT_DOCS_BY_LEVEL.Postgraduate,
        seats_total: seatMetrics.seats_total,
        seats_available: seatMetrics.seats_available,
        banner_image_url:
          enriched.banner_image_url ||
          enriched.bannerImageUrl ||
          enriched.image ||
          getCourseMedia(enriched).image ||
          null,
        description: enriched.description || enriched.tagline || '',
        is_saved: isWishlisted(enriched.slug),
        tag: enriched.tag || '',
        specialization: enriched.specialization || '',
        programme: enriched.programme || '',
      };
    });
  }, [courses, countryCode, currencyCode, isWishlisted]);

  const filterOptions = useMemo(() => {
    const levels = [...new Set(adaptedProgrammes.map((p) => p.level).filter(Boolean))];
    const categories = [...new Set(adaptedProgrammes.map((p) => p.category).filter(Boolean))].sort();
    const universities = [...new Set(adaptedProgrammes.map((p) => p.university).filter(Boolean))].sort();
    const durations = [...new Set(adaptedProgrammes.map((p) => p.duration_months))].sort((a, b) => a - b);
    const modes = [...new Set(adaptedProgrammes.flatMap((p) => p.modes || [p.mode]).filter(Boolean))].sort();
    return { levels, categories, universities, durations, modes };
  }, [adaptedProgrammes]);

  const filteredProgrammes = useMemo(() => {
    const query = filters.search.trim().toLowerCase();
    const tokens = query ? query.split(/\s+/) : [];

    const matched = adaptedProgrammes.filter((prog) => {
      if (filters.level !== 'All' && prog.level !== filters.level) return false;
      if (filters.category !== 'All' && prog.category !== filters.category) return false;
      if (filters.university !== 'All' && prog.university !== filters.university) return false;
      if (filters.duration !== 'All' && String(prog.duration_months) !== String(filters.duration)) {
        return false;
      }
      if (filters.mode !== 'All' && !(prog.modes || [prog.mode]).includes(filters.mode)) {
        return false;
      }
      if (tokens.length > 0) {
        const haystack = [
          prog.title,
          prog.university,
          prog.category,
          prog.level,
          prog.specialization,
          prog.programme,
          prog.description,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!tokens.every((t) => haystack.includes(t))) return false;
      }
      return true;
    });

    return matched.sort((a, b) => {
      if (filters.sort === 'duration') {
        return a.duration_months - b.duration_months || a.fees_per_year - b.fees_per_year;
      }
      if (filters.sort === 'fees-asc') {
        return a.fees_per_year - b.fees_per_year;
      }
      if (filters.sort === 'seats-desc') {
        return b.seats_available - a.seats_available;
      }
      return (
        getDefaultCoursePriority(a) - getDefaultCoursePriority(b) ||
        (TAG_RANK[a.tag] ?? 9) - (TAG_RANK[b.tag] ?? 9) ||
        Number(a.id) - Number(b.id)
      );
    });
  }, [adaptedProgrammes, filters]);

  const visibleProgrammes = showAll
    ? filteredProgrammes
    : filteredProgrammes.slice(0, PAGE_SIZE);

  const compareCourses = useMemo(
    () => compareIds.map((id) => courses.find((c) => c.id === id)).filter(Boolean),
    [compareIds, courses]
  );

  return (
    <section id="programs" className="fp-section" aria-labelledby="sh-pf-title">
      <div className="fp-container">
        <div className="fp-header">
          <h2 id="sh-pf-title" className="fp-heading">
            Find the <span className="fp-heading__accent">Right Programme</span> for You
          </h2>
          <p className="fp-subtitle">
            Explore programmes by study area, qualification, duration, and institution.
          </p>
        </div>

        <FilterPanel
          filters={filters}
          options={filterOptions}
          resultCount={filteredProgrammes.length}
          hasActiveFilters={hasActiveFilters}
          onFilterChange={handleFilterChange}
          onClearFilters={handleClearFilters}
        />

        {compareNotice && (
          <div className="sh-inline-alert" role="status">
            <span>{compareNotice}</span>
            <button type="button" onClick={dismissCompareNotice}>
              Dismiss
            </button>
          </div>
        )}

        {catalogLoading ? (
          <div className="fp-grid" aria-busy="true" aria-label="Loading programmes">
            {[0, 1, 2].map((idx) => (
              <div key={idx} className="fp-skeleton" aria-hidden="true">
                <div className="fp-skeleton__banner" />
                <div className="fp-skeleton__body">
                  <div className="fp-skeleton__line fp-skeleton__line--short" />
                  <div className="fp-skeleton__line fp-skeleton__line--title" />
                  <div className="fp-skeleton__line fp-skeleton__line--chips" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredProgrammes.length === 0 ? (
          <div className="fp-empty" role="status">
            <h3>No matching programmes found</h3>
            <p>
              Try adjusting your search or clearing one or more filters to explore all available
              programmes.
            </p>
            <button type="button" className="fp-btn fp-btn--primary" onClick={handleClearFilters}>
              Clear filters
            </button>
          </div>
        ) : (
          <>
            <div className="fp-grid">
              {visibleProgrammes.map((programme) => (
                <ProgrammeCard
                  key={programme.id}
                  programme={programme}
                  formattedFee={formatCurrencyAmount(programme.fees_per_year, countryCode)}
                  onToggleSave={toggleWishlist}
                  onQuickView={(prog) => setQuickViewProgramme(prog)}
                />
              ))}
            </div>

            {filteredProgrammes.length > PAGE_SIZE && (
              <div className="fp-more-wrap">
                <button
                  type="button"
                  className="fp-btn fp-btn--outline"
                  onClick={() => setShowAll((prev) => !prev)}
                >
                  {showAll
                    ? 'Show fewer programmes'
                    : `Show all ${filteredProgrammes.length} programmes`}
                </button>
              </div>
            )}

            {compareCourses.length > 0 && (
              <div className="sh-compare-bar" role="region" aria-label="Course comparison">
                <div className="sh-compare-bar__copy">
                  <strong>{compareCourses.length}/3 programmes selected for comparison</strong>
                  <span>{compareCourses.map((course) => course.title).join(' · ')}</span>
                </div>
                <div className="sh-compare-bar__actions">
                  <button
                    type="button"
                    className="fp-btn fp-btn--primary"
                    onClick={() => setIsCompareOpen(true)}
                  >
                    Compare side by side
                  </button>
                  <button
                    type="button"
                    className="fp-btn fp-btn--outline"
                    onClick={clearCompare}
                  >
                    Clear
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        <p className="sh-fee-note">
          {getFeeListNotice(currencyCode)} Switch currency in the header to see regional pricing.
        </p>

        <QuickViewModal
          programme={quickViewProgramme}
          formattedAnnualFee={
            quickViewProgramme
              ? formatCurrencyAmount(quickViewProgramme.fees_per_year, countryCode)
              : ''
          }
          formattedTotalFee={
            quickViewProgramme
              ? formatCurrencyAmount(quickViewProgramme.total_fee, countryCode)
              : ''
          }
          isCompared={quickViewProgramme ? isCompared(quickViewProgramme.id) : false}
          onClose={() => setQuickViewProgramme(null)}
          onCompare={toggleCompare}
        />

        <CourseCompareModal
          isOpen={isCompareOpen}
          courses={compareCourses}
          onClose={() => setIsCompareOpen(false)}
          onRemove={removeCompare}
          onClearAll={clearCompare}
        />
      </div>
    </section>
  );
}
