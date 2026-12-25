import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdmissionIcon } from './AdmissionIcons';
import { formatCurrencyAmount } from '../../services/countryCurrencyService';

const LEVEL_BUTTONS = [
  { id: 'UG', label: 'Undergraduate' },
  { id: 'PG', label: 'Postgraduate' },
  { id: 'Diploma', label: 'Diploma' },
  { id: 'Certificate', label: 'Certificate' },
  { id: 'Short Course', label: 'Short course' },
];

const CURVED_TRAILS = [
  {
    color: '#8b6cf0',
    d: 'M-60 95 C 240 20, 480 175, 820 85 S 1260 30, 1500 110',
    dur: '6.8s',
    delay: '0s',
  },
  {
    color: '#e8741c',
    d: 'M-60 215 C 260 290, 540 120, 860 230 S 1240 310, 1500 185',
    dur: '8.4s',
    delay: '1.2s',
  },
  {
    color: '#14a39a',
    d: 'M-60 355 C 220 270, 520 430, 840 340 S 1220 250, 1500 370',
    dur: '7.5s',
    delay: '0.6s',
  },
  {
    color: '#8b6cf0',
    d: 'M-60 495 C 280 560, 560 400, 900 500 S 1240 570, 1500 470',
    dur: '9.6s',
    delay: '2.1s',
  },
  {
    color: '#e8741c',
    d: 'M-60 620 C 240 540, 540 680, 880 595 S 1260 520, 1500 635',
    dur: '8.0s',
    delay: '1.7s',
  },
];

const INITIAL_VISIBLE_COUNT = 8;

export default function AdmissionsDiscoverSection({
  publishedCourses,
  coursesLoading,
  filteredCatalogue,
  openProgrammesCount,
  offeringsBySlug,
  offeringsFromApi,
  progSearch,
  setProgSearch,
  selectedLevelKey,
  onSelectLevelButton,
  academicStream,
  onStreamChange,
  programmeFilter,
  onProgrammeFilterChange,
  specialization,
  setSpecialization,
  learningMode,
  setLearningMode,
  filterOptions,
  hasActiveFilters,
  onClearFilters,
  activeProgramme,
  setSelectedSlug,
  requestedCourseNotFound,
  noActiveIntake,
  activeOfferings,
  hasOpenIntake,
  feePlan,
  countryCode,
  onChooseProgramme,
  onClearSelection,
}) {
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_COUNT);

  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE_COUNT);
  }, [
    selectedLevelKey,
    progSearch,
    academicStream,
    programmeFilter,
    specialization,
    learningMode,
  ]);

  const visibleProgrammes = useMemo(
    () => filteredCatalogue.slice(0, visibleCount),
    [filteredCatalogue, visibleCount]
  );

  const remainingCount = Math.max(0, filteredCatalogue.length - visibleProgrammes.length);

  return (
    <section
      id="choose-programme"
      className="sh-adm-finder"
      aria-labelledby="choose-programme-heading"
    >
      {/* Decorative background: 3 soft blurred glows + 5 curved SVG lines */}
      <div className="sh-adm-finder-bg" aria-hidden="true">
        <div className="sh-adm-glow sh-adm-glow--1" />
        <div className="sh-adm-glow sh-adm-glow--2" />
        <div className="sh-adm-glow sh-adm-glow--3" />

        <svg
          className="sh-adm-finder-trails"
          viewBox="0 0 1440 700"
          preserveAspectRatio="none"
          fill="none"
        >
          {CURVED_TRAILS.map((trail, idx) => (
            <g key={idx}>
              <path
                d={trail.d}
                stroke={trail.color}
                strokeOpacity="0.25"
                strokeWidth="2"
              />
              <path
                d={trail.d}
                className="sh-adm-trail-pulse"
                stroke={trail.color}
                strokeOpacity="0.9"
                strokeWidth="2.5"
                strokeLinecap="round"
                pathLength="100"
                style={{
                  '--trail-dur': trail.dur,
                  '--trail-delay': trail.delay,
                }}
              />
            </g>
          ))}
        </svg>
      </div>

      <div className="sh-adm-top-container">
        <div className="sh-adm-finder__head">
          <h2 id="choose-programme-heading" className="sh-adm-finder__h2">
            Discover programmes that match your goals
          </h2>
          <p className="sh-adm-finder__sub">Choose a level to narrow the list.</p>
          <p className="sh-adm-finder__count-line">
            {publishedCourses.length} published programmes
            {offeringsFromApi
              ? ` · ${openProgrammesCount} currently supported by active visible offerings.`
              : '.'}
          </p>
        </div>

        <div className="sh-adm-finder__notice" role="note">
          <AdmissionIcon name="info" />
          <p>
            <strong>Availability notice:</strong> Programme publication does not necessarily mean
            applications are currently open. Application availability, university, intake and
            deadlines are determined by active partner institution offerings.
          </p>
        </div>

        {/* Search & dependent filters */}
        <div className="sh-adm-finder__filters">
          <div className="sh-adm-finder__filter-grid">
            <div className="sh-adm-finder__search-wrap">
              <svg
                className="sh-adm-finder__search-ic"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="9" cy="9" r="6" />
                <path d="m16.5 16.5-3.2-3.2" />
              </svg>
              <input
                id="adm-filter-search"
                type="search"
                className="sh-adm-finder__input"
                placeholder="Search programme, specialisation, or university..."
                value={progSearch}
                onChange={(e) => setProgSearch(e.target.value)}
                aria-label="Search published programmes"
              />
            </div>

            <select
              id="adm-filter-stream"
              className="sh-adm-finder__select"
              value={academicStream}
              onChange={(e) => onStreamChange(e.target.value)}
              aria-label="Filter by academic stream"
            >
              <option value="All">All Streams</option>
              {filterOptions.academicStreams.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              id="adm-filter-programme"
              className="sh-adm-finder__select"
              value={programmeFilter}
              onChange={(e) => onProgrammeFilterChange(e.target.value)}
              aria-label="Filter by programme type"
            >
              <option value="All">All Programmes</option>
              {filterOptions.programmes.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            <select
              id="adm-filter-specialization"
              className="sh-adm-finder__select"
              value={specialization}
              onChange={(e) => setSpecialization(e.target.value)}
              aria-label="Filter by specialisation"
            >
              <option value="All">All Specialisations</option>
              {filterOptions.specializations.map((sp) => (
                <option key={sp} value={sp}>
                  {sp}
                </option>
              ))}
            </select>
          </div>

          <div className="sh-adm-finder__meta">
            <div className="sh-adm-finder__showing">
              Showing <strong>{filteredCatalogue.length}</strong> of {publishedCourses.length}{' '}
              published programmes
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
              <select
                id="adm-filter-mode"
                className="sh-adm-finder__select"
                style={{ width: 'auto', minWidth: 180 }}
                value={learningMode}
                onChange={(e) => setLearningMode(e.target.value)}
                aria-label="Filter by learning mode"
              >
                <option value="All">All Learning Modes</option>
                {filterOptions.learningModes.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={onClearFilters}
                  className="sh-adm-top-btn sh-adm-top-btn--secondary"
                >
                  Clear filters
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Left 240px level rail + Right programme rows */}
        <div className="sh-adm-finder__layout">
          <div
            className="sh-adm-level-rail"
            role="group"
            aria-label="Filter programmes by level"
          >
            {LEVEL_BUTTONS.map((lvl) => {
              const isSelected = selectedLevelKey === lvl.id;
              return (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => onSelectLevelButton(isSelected ? 'All' : lvl.id)}
                  aria-pressed={isSelected}
                  className={`sh-adm-level-btn${isSelected ? ' is-active' : ''}`}
                >
                  <span>{lvl.label}</span>
                </button>
              );
            })}
          </div>

          <div className="sh-adm-finder__results">
            {coursesLoading && publishedCourses.length === 0 ? (
              <div className="sh-adm-row-list" aria-label="Loading programmes">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="sh-adm-row-skeleton" aria-hidden="true">
                    <div className="sh-adm-skel-line sh-adm-skel-line--lg" style={{ width: '58%' }} />
                    <div className="sh-adm-skel-line sh-adm-skel-line--sm" style={{ width: '36%' }} />
                  </div>
                ))}
              </div>
            ) : visibleProgrammes.length > 0 ? (
              <>
                <div key={selectedLevelKey} className="sh-adm-row-list">
                  {visibleProgrammes.map((course, idx) => {
                    const isSelected = activeProgramme?.slug === course.slug;
                    const courseOffs = offeringsBySlug[course.slug] || [];
                    const courseOpen = courseOffs.some((o) => Boolean(o.isAcceptingApplications));
                    return (
                      <div
                        key={course.slug}
                        className={`sh-adm-prog-row${isSelected ? ' is-selected' : ''}`}
                        style={{ '--row-index': Math.min(idx, 7) }}
                      >
                        <span className="sh-adm-prog-row__accent" aria-hidden="true" />
                        <div
                          className="sh-adm-prog-row__main"
                          role="button"
                          tabIndex={0}
                          aria-pressed={isSelected}
                          onClick={() => setSelectedSlug(course.slug)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setSelectedSlug(course.slug);
                            }
                          }}
                        >
                          <h3 className="sh-adm-prog-row__title">{course.title}</h3>
                          <div className="sh-adm-prog-row__sub">
                            <span>
                              {course.programme || course.programmeLevel} · {course.academicStream}
                            </span>
                            {isSelected ? (
                              <span className="sh-adm-prog-row__badge is-selected">
                                · Selected
                              </span>
                            ) : offeringsFromApi && courseOpen ? (
                              <span className="sh-adm-prog-row__badge">· Open intake</span>
                            ) : null}
                          </div>
                        </div>

                        <div className="sh-adm-prog-row__actions">
                          <Link
                            to={`/courses/${encodeURIComponent(course.slug)}`}
                            className="sh-adm-top-btn sh-adm-top-btn--secondary"
                          >
                            View details
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {remainingCount > 0 && (
                  <div className="sh-adm-show-more-wrap">
                    <button
                      type="button"
                      onClick={() => setVisibleCount((c) => c + INITIAL_VISIBLE_COUNT)}
                      className="sh-adm-top-btn sh-adm-top-btn--secondary"
                    >
                      Show more ({remainingCount} remaining)
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="sh-adm-finder__empty">
                <p>No published programmes match the selected filters.</p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={onClearFilters}
                    className="sh-adm-top-btn sh-adm-top-btn--primary"
                  >
                    Reset all filters
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {requestedCourseNotFound && (
          <div className="sh-adm-finder__notice" role="alert" style={{ marginTop: 18 }}>
            <AdmissionIcon name="info" />
            <p>
              The requested programme could not be found in the published catalogue. Please select
              an available programme above.
            </p>
          </div>
        )}

        {/* Selected programme summary & Start full application */}
        {activeProgramme ? (
          <div className="sh-adm-selected-bar">
            <div className="sh-adm-selected-bar__info">
              <div className="sh-adm-selected-bar__eyebrow">Selected programme</div>
              <div className="sh-adm-selected-bar__title">{activeProgramme.title}</div>
              <div className="sh-adm-selected-bar__meta">
                {activeProgramme.programmeLevel} · {activeProgramme.academicStream} ·{' '}
                {activeProgramme.programme} · {activeProgramme.months} Months ·{' '}
                {(activeProgramme.learningModes || []).join(' / ')}
                {feePlan?.pricing?.amountPaid > 0
                  ? ` · Payable Fee: ${formatCurrencyAmount(feePlan.pricing.amountPaid, countryCode)}`
                  : ''}
              </div>
              {noActiveIntake ? (
                <div className="sh-adm-selected-bar__meta" style={{ color: '#b45309', marginTop: 4 }}>
                  <strong>No active intake currently open:</strong> This programme is published,
                  but applications are not currently available through an active offering.
                </div>
              ) : activeOfferings[0] ? (
                <div className="sh-adm-selected-bar__meta" style={{ marginTop: 4 }}>
                  <strong>Partner Institution:</strong> {activeOfferings[0].universityName} ·{' '}
                  <strong>Intake:</strong> {activeOfferings[0].intakeLabel} ·{' '}
                  <strong>Deadline:</strong> {activeOfferings[0].applicationDeadline || 'TBA'}
                </div>
              ) : null}
            </div>

            <div className="sh-adm-selected-bar__actions">
              <Link
                to={`/courses/${encodeURIComponent(activeProgramme.slug)}`}
                className="sh-adm-top-btn sh-adm-top-btn--secondary"
              >
                View details
              </Link>
              {hasOpenIntake ? (
                <Link
                  to={`/apply?course=${encodeURIComponent(activeProgramme.slug)}`}
                  className="sh-adm-top-btn sh-adm-top-btn--primary"
                >
                  <span>Start full application</span>
                  <AdmissionIcon name="arrow_forward" />
                </Link>
              ) : null}
              <button
                type="button"
                onClick={() => onChooseProgramme(activeProgramme.slug)}
                className="sh-adm-top-btn sh-adm-top-btn--secondary"
              >
                Quick admission enquiry
              </button>
              <button
                type="button"
                onClick={onClearSelection}
                className="sh-adm-top-btn sh-adm-top-btn--secondary"
              >
                Clear selection
              </button>
            </div>
          </div>
        ) : (
          <div className="sh-adm-selected-bar">
            <div className="sh-adm-selected-bar__info">
              <div className="sh-adm-selected-bar__meta">
                Select a programme above to view its qualification, fee, and eligibility details,
                and enable your full application.
              </div>
            </div>
            <div className="sh-adm-selected-bar__actions">
              <button
                type="button"
                disabled
                aria-disabled="true"
                className="sh-adm-top-btn sh-adm-top-btn--primary"
              >
                <span>Start full application</span>
                <AdmissionIcon name="arrow_forward" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
