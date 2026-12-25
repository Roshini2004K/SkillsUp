import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import AdmissionTimeline from '../components/admissions/AdmissionTimeline';
import EligibilitySection from '../components/admissions/EligibilitySection';
import RequiredDocumentsSection from '../components/admissions/RequiredDocumentsSection';
import TrackingSupportSection from '../components/admissions/TrackingSupportSection';
import AdmissionApplicationForm from '../components/admissions/AdmissionApplicationForm';
import AdmissionFaq from '../components/admissions/AdmissionFaq';
import { AdmissionIcon } from '../components/admissions/AdmissionIcons';
import AdmissionsHeroSection, { isShortCourseProgramme } from '../components/admissions/AdmissionsHeroSection';
import AdmissionsDiscoverSection from '../components/admissions/AdmissionsDiscoverSection';
import { usePlatform } from '../context/PlatformContext';
import { fetchFeePlannerApi, fetchPublicOfferingsCatalogApi } from '../api/backendApi';
import { usePublishedCourses } from '../services/domainServices';
import { formatCurrencyAmount, SUPPORTED_COUNTRIES } from '../services/countryCurrencyService';
import {
  getDefaultCoursePriority,
  getDependentFilterOptions,
  matchesTaxonomyFilters,
  normalizeCourses,
} from '../utils/programmeTaxonomy';
import {
  ADMISSIONS_FOOTER_BRAND,
  ADMISSIONS_FOOTER_COLUMNS,
} from '../data/admissionsPageData';
import '../styles/stitchAdmissions.css';
import '../styles/admissionsRedesignTop.css';

function scrollToEnquiryForm() {
  const el = document.getElementById('enquiry-form');
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

const DEFAULT_DOCUMENT_REQUIREMENTS = [
  {
    icon: 'badge',
    category: 'identity',
    label: 'Government Photo ID (Passport, National ID, or Driving Licence)',
    mandatory: true,
    wide: false,
  },
  {
    icon: 'workspace_premium',
    category: 'academic',
    label: 'Degree Certificate & Official Semester-Wise Transcripts',
    mandatory: true,
    wide: false,
  },
  {
    icon: 'folder_open',
    category: 'experience',
    label: 'CV & Work Experience Confirmation (if applicable)',
    mandatory: false,
    wide: false,
  },
  {
    icon: 'description',
    category: 'supporting',
    label: 'Supporting Documents (SOP, Reference Letters, or Name-Change Record)',
    mandatory: false,
    wide: false,
  },
];

const CATEGORY_ICON_MAP = {
  identity: 'badge',
  academic: 'workspace_premium',
  experience: 'folder_open',
  supporting: 'description',
};

export default function AdmissionsPage() {
  const { user, countryCode, setGuestCountry } = usePlatform();
  const [searchParams] = useSearchParams();
  const { courses: rawPublishedCourses, loading: coursesLoading } = usePublishedCourses();
  const publishedCourses = useMemo(() => normalizeCourses(rawPublishedCourses), [rawPublishedCourses]);

  const [progSearch, setProgSearch] = useState('');
  const [selectedLevelKey, setSelectedLevelKey] = useState('All');
  const programmeLevel = selectedLevelKey === 'Short Course' ? 'Certificate' : selectedLevelKey;
  const [academicStream, setAcademicStream] = useState('All');
  const [programmeFilter, setProgrammeFilter] = useState('All');
  const [specialization, setSpecialization] = useState('All');
  const [learningMode, setLearningMode] = useState('All');
  const [selectedSlug, setSelectedSlug] = useState(() => searchParams.get('course') || '');
  const [selectedProgramme, setSelectedProgramme] = useState('');
  const [offerings, setOfferings] = useState([]);
  const [offeringsFromApi, setOfferingsFromApi] = useState(false);
  const [feePlan, setFeePlan] = useState(null);
  const [feeLoading, setFeeLoading] = useState(false);
  const [feeError, setFeeError] = useState('');

  useEffect(() => {
    const paramSlug = searchParams.get('course') || '';
    setSelectedSlug(paramSlug);
  }, [searchParams]);

  useEffect(() => {
    let cancelled = false;
    fetchPublicOfferingsCatalogApi()
      .then((res) => {
        if (cancelled) return;
        setOfferings(Array.isArray(res?.offerings) ? res.offerings : []);
        setOfferingsFromApi(true);
      })
      .catch(() => {
        if (!cancelled) {
          setOfferings([]);
          setOfferingsFromApi(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filterOptions = useMemo(
    () =>
      getDependentFilterOptions(publishedCourses, {
        programmeLevel,
        academicStream,
        programme: programmeFilter,
      }),
    [publishedCourses, programmeLevel, academicStream, programmeFilter]
  );

  const filteredCatalogue = useMemo(() => {
    const q = progSearch.trim().toLowerCase();
    const tokens = q ? q.split(/\s+/) : [];

    return publishedCourses
      .filter((c) => {
        if (selectedLevelKey === 'Short Course' && !isShortCourseProgramme(c)) {
          return false;
        }
        if (selectedLevelKey === 'Certificate' && isShortCourseProgramme(c)) {
          return false;
        }
        if (
          !matchesTaxonomyFilters(c, {
            programmeLevel,
            academicStream,
            programme: programmeFilter,
            specialization,
            learningMode,
          })
        ) {
          return false;
        }
        if (tokens.length > 0) {
          const blob = `${c.title} ${c.field} ${c.programmeLevel} ${c.academicStream} ${c.programme} ${c.specialization} ${c.degree || c.level} ${c.university}`.toLowerCase();
          if (!tokens.every((t) => blob.includes(t))) return false;
        }
        return true;
      })
      .sort((a, b) => getDefaultCoursePriority(a) - getDefaultCoursePriority(b) || a.id - b.id);
  }, [
    publishedCourses,
    progSearch,
    selectedLevelKey,
    programmeLevel,
    academicStream,
    programmeFilter,
    specialization,
    learningMode,
  ]);

  const offeringsBySlug = useMemo(() => {
    const map = {};
    offerings.forEach((off) => {
      if (!map[off.courseSlug]) map[off.courseSlug] = [];
      map[off.courseSlug].push(off);
    });
    return map;
  }, [offerings]);

  const openProgrammesCount = useMemo(
    () =>
      publishedCourses.filter((c) =>
        (offeringsBySlug[c.slug] || []).some((o) => Boolean(o.isAcceptingApplications))
      ).length,
    [publishedCourses, offeringsBySlug]
  );

  const activeProgramme = useMemo(() => {
    if (!selectedSlug) return null;
    return publishedCourses.find((c) => c.slug === selectedSlug) || null;
  }, [publishedCourses, selectedSlug]);

  const requestedCourseNotFound = Boolean(
    selectedSlug && publishedCourses.length > 0 && !activeProgramme
  );

  useEffect(() => {
    setSelectedProgramme(activeProgramme?.title || '');
  }, [activeProgramme?.title]);

  useEffect(() => {
    let cancelled = false;
    if (!activeProgramme?.slug) {
      setFeePlan(null);
      setFeeError('');
      setFeeLoading(false);
      return undefined;
    }
    setFeeLoading(true);
    setFeeError('');
    fetchFeePlannerApi(activeProgramme.slug, countryCode)
      .then((data) => {
        if (!cancelled) {
          setFeePlan(data);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setFeePlan(null);
          setFeeError(err?.message || 'Unable to load authoritative fee schedule right now.');
        }
      })
      .finally(() => {
        if (!cancelled) setFeeLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeProgramme?.slug, countryCode]);

  const activeOfferings = useMemo(() => {
    if (!activeProgramme) return [];
    return (offeringsBySlug[activeProgramme.slug] || [])
      .slice()
      .sort((a, b) => Number(Boolean(b.isAcceptingApplications)) - Number(Boolean(a.isAcceptingApplications)));
  }, [activeProgramme, offeringsBySlug]);

  const primaryOffering = activeOfferings[0] || null;
  const hasOpenIntake = activeOfferings.some((o) => Boolean(o.isAcceptingApplications));
  const noActiveIntake = Boolean(activeProgramme && offeringsFromApi && !hasOpenIntake);

  const activeDocumentsChecklist = useMemo(() => {
    if (Array.isArray(primaryOffering?.requiredDocuments) && primaryOffering.requiredDocuments.length > 0) {
      return primaryOffering.requiredDocuments.map((d) => ({
        icon: CATEGORY_ICON_MAP[d.category] || 'description',
        category: d.category || 'supporting',
        label: d.label,
        mandatory: Boolean(d.mandatory),
        wide: false,
      }));
    }
    return DEFAULT_DOCUMENT_REQUIREMENTS;
  }, [primaryOffering]);

  const qualificationEligibility = useMemo(() => {
    if (!activeProgramme) return '';
    return (
      primaryOffering?.eligibilityQualification ||
      primaryOffering?.programmeEligibilityOverview ||
      activeProgramme.eligibilityOverview ||
      'To be confirmed by institution'
    );
  }, [activeProgramme, primaryOffering]);

  const hasActiveFilters =
    selectedLevelKey !== 'All' ||
    academicStream !== 'All' ||
    programmeFilter !== 'All' ||
    specialization !== 'All' ||
    learningMode !== 'All' ||
    progSearch.trim() !== '';

  const handleLevelChange = (val) => {
    setSelectedLevelKey(val);
    setAcademicStream('All');
    setProgrammeFilter('All');
    setSpecialization('All');
    setLearningMode('All');
  };

  const handleStreamChange = (val) => {
    setAcademicStream(val);
    setProgrammeFilter('All');
    setSpecialization('All');
    setLearningMode('All');
  };

  const handleProgrammeFilterChange = (val) => {
    setProgrammeFilter(val);
    setSpecialization('All');
    setLearningMode('All');
  };

  const handleClearFilters = () => {
    setProgSearch('');
    setSelectedLevelKey('All');
    setAcademicStream('All');
    setProgrammeFilter('All');
    setSpecialization('All');
    setLearningMode('All');
  };

  const handleClearSelection = () => {
    setSelectedSlug('');
    setSelectedProgramme('');
  };

  const handleChooseProgramme = (programmeTitleOrSlug) => {
    const found = publishedCourses.find(
      (c) => c.slug === programmeTitleOrSlug || c.title === programmeTitleOrSlug
    );
    if (found) {
      setSelectedSlug(found.slug);
      setSelectedProgramme(found.title);
    } else {
      setSelectedProgramme(programmeTitleOrSlug);
    }
    scrollToEnquiryForm();
  };

  const trackingHref = user ? '/student/applications' : '/login?next=%2Fstudent%2Fapplications';

  return (
    <div className="sp-shell">
      <Header alwaysSolid />

      <main id="main-content" className="sh-adm-root">
        {/* SECTION 1 – ADMISSION HERO ("Campus and caps") */}
        <AdmissionsHeroSection
          courses={publishedCourses}
          loading={coursesLoading}
          offeringsBySlug={offeringsBySlug}
          offeringsFromApi={offeringsFromApi}
          activeProgramme={activeProgramme}
          hasOpenIntake={hasOpenIntake}
        />

        {/* SECTION 2 – PUBLISHED PROGRAMME SELECTION ("Finder list") */}
        <AdmissionsDiscoverSection
          publishedCourses={publishedCourses}
          coursesLoading={coursesLoading}
          filteredCatalogue={filteredCatalogue}
          openProgrammesCount={openProgrammesCount}
          offeringsBySlug={offeringsBySlug}
          offeringsFromApi={offeringsFromApi}
          progSearch={progSearch}
          setProgSearch={setProgSearch}
          selectedLevelKey={selectedLevelKey}
          onSelectLevelButton={handleLevelChange}
          academicStream={academicStream}
          onStreamChange={handleStreamChange}
          programmeFilter={programmeFilter}
          onProgrammeFilterChange={handleProgrammeFilterChange}
          specialization={specialization}
          setSpecialization={setSpecialization}
          learningMode={learningMode}
          setLearningMode={setLearningMode}
          filterOptions={filterOptions}
          hasActiveFilters={hasActiveFilters}
          onClearFilters={handleClearFilters}
          activeProgramme={activeProgramme}
          setSelectedSlug={setSelectedSlug}
          requestedCourseNotFound={requestedCourseNotFound}
          noActiveIntake={noActiveIntake}
          activeOfferings={activeOfferings}
          hasOpenIntake={hasOpenIntake}
          feePlan={feePlan}
          countryCode={countryCode}
          onChooseProgramme={handleChooseProgramme}
          onClearSelection={handleClearSelection}
        />

        {/* SECTION 3 – HOW ADMISSION WORKS */}
        <AdmissionTimeline />

        {/* SECTION 4 – ELIGIBILITY REQUIREMENTS */}
        <EligibilitySection
          activeProgramme={activeProgramme}
          primaryOffering={primaryOffering}
          qualificationEligibility={qualificationEligibility}
        />

        {/* SECTION 5 – REQUIRED DOCUMENTS */}
        <RequiredDocumentsSection
          documents={activeDocumentsChecklist}
          activeProgramme={activeProgramme}
          hasOpenIntake={hasOpenIntake}
        />

        {/* SECTION 6 – FEES AND PAYMENT INFORMATION */}
        <section
          id="fees-section"
          className="sh-adm-fees-section"
          aria-labelledby="fees-section-heading"
        >
          <div className="sh-adm-fees-bg" aria-hidden="true">
            <div className="sh-adm-fees-wave sh-adm-fees-wave--top">
              <svg viewBox="0 0 2400 120" preserveAspectRatio="none">
                <path
                  d="M0 60 Q 150 15 300 60 T 600 60 T 900 60 T 1200 60 T 1500 60 T 1800 60 T 2100 60 T 2400 60"
                  fill="none"
                  stroke="#ffdcb8"
                  strokeWidth="70"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <div className="sh-adm-fees-wave sh-adm-fees-wave--bottom-1">
              <svg viewBox="0 0 2400 120" preserveAspectRatio="none">
                <path
                  d="M0 60 Q 150 105 300 60 T 600 60 T 900 60 T 1200 60 T 1500 60 T 1800 60 T 2100 60 T 2400 60"
                  fill="none"
                  stroke="#ffc794"
                  strokeWidth="70"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <div className="sh-adm-fees-wave sh-adm-fees-wave--bottom-2">
              <svg viewBox="0 0 2400 120" preserveAspectRatio="none">
                <path
                  d="M0 60 Q 150 20 300 60 T 600 60 T 900 60 T 1200 60 T 1500 60 T 1800 60 T 2100 60 T 2400 60"
                  fill="none"
                  stroke="#c9b6ff"
                  strokeWidth="70"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>

          <div className="sh-adm-fees-container">
            <div className="sh-adm-fees-header">
              <span className="sh-adm-pill sh-adm-fees-pill">
                Fees &amp; Payment Information
              </span>
              <h2 id="fees-section-heading" className="sh-adm-fees-title">
                Know Your Programme Fees
              </h2>
              <p className="sh-adm-fees-subtitle">
                Review the applicable tuition fee and currency based on the selected programme,
                partner offering and country.
              </p>

              <div className="sh-adm-fees-currency">
                <label htmlFor="adm-fee-country" className="sh-adm-fees-currency__label">
                  Country / Currency
                </label>
                <select
                  id="adm-fee-country"
                  className="sh-adm-select sh-adm-fees-currency__select"
                  value={countryCode}
                  onChange={(e) => setGuestCountry(e.target.value)}
                  aria-label="Select country and currency"
                >
                  {SUPPORTED_COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name} ({c.currency})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="sh-adm-fees-layout">
              <div className="sh-adm-fee-main-card">
                <div className="sh-adm-fee-main-card__content">
                  <span className="sh-adm-fee-card__eyebrow">Programme Pricing</span>
                  <h3 className="sh-adm-fee-main-card__title">
                    {activeProgramme ? activeProgramme.title : 'Select a Programme to View Fee'}
                  </h3>

                  {!activeProgramme ? (
                    <p className="sh-adm-fee-card__desc">
                      Select a programme above to view published tuition fee, applicable discount,
                      net payable amount, and currency ({countryCode}).
                    </p>
                  ) : feeLoading ? (
                    <p className="sh-adm-fee-card__desc">Loading fee schedule from database...</p>
                  ) : feeError ? (
                    <p className="sh-adm-fee-card__desc" style={{ color: '#b91c1c' }}>
                      {feeError}
                    </p>
                  ) : feePlan?.pricing ? (
                    <div className="sh-adm-fee-breakdown">
                      <div className="sh-adm-fee-breakdown__row">
                        <span>Published Tuition Fee</span>
                        <strong>
                          {formatCurrencyAmount(feePlan.pricing.baseFee, feePlan.pricing.countryCode)} (
                          {feePlan.pricing.currency})
                        </strong>
                      </div>
                      {feePlan.pricing.discount > 0 && (
                        <div className="sh-adm-fee-breakdown__row">
                          <span>Applicable Discount</span>
                          <strong>
                            -{formatCurrencyAmount(feePlan.pricing.discount, feePlan.pricing.countryCode)}
                          </strong>
                        </div>
                      )}
                      <div className="sh-adm-fee-breakdown__row sh-adm-fee-breakdown__row--total">
                        <span>Net Payable Amount</span>
                        <strong>
                          {formatCurrencyAmount(feePlan.pricing.amountPaid, feePlan.pricing.countryCode)} (
                          {feePlan.pricing.currency})
                        </strong>
                      </div>
                    </div>
                  ) : (
                    <p className="sh-adm-fee-card__desc">
                      Fee pricing is not currently available for this programme and region.
                    </p>
                  )}
                </div>

                <div className="sh-adm-fee-main-card__actions">
                  <Link
                    to={activeProgramme && hasOpenIntake ? `/apply?course=${encodeURIComponent(activeProgramme.slug)}` : '/apply'}
                    className="sh-adm-fee-orange-btn"
                  >
                    <span className="sh-adm-fee-orange-btn__shine" aria-hidden="true" />
                    <span className="sh-adm-fee-orange-btn__label">Start your application</span>
                    <span className="sh-adm-fee-orange-btn__arrow" aria-hidden="true">
                      <AdmissionIcon name="arrow_forward" />
                    </span>
                  </Link>
                </div>
              </div>

              <div className="sh-adm-fees-side">
                <div className="sh-adm-fee-side-card">
                  <span className="sh-adm-fee-card__eyebrow">Fee Information Notice</span>
                  <h3 className="sh-adm-fee-card__title">Pricing &amp; Confirmation</h3>
                  <p className="sh-adm-fee-card__desc">
                    The fee displayed is retrieved from the SkillsPath programme pricing records. The
                    final applicable amount and payment instructions are confirmed during the
                    admission process.
                  </p>
                </div>

                <div className="sh-adm-fee-side-card">
                  <span className="sh-adm-fee-card__eyebrow">Payment Process</span>
                  <h3 className="sh-adm-fee-card__title">Verification After Approval</h3>
                  <p className="sh-adm-fee-card__desc">
                    {feePlan?.paymentSchedule?.[0]?.dueCondition ||
                      'Payment instructions are provided after admission approval. Applicants follow the available settlement process, and SkillsPath Admin verifies the submitted payment before confirming enrolment.'}{' '}
                    SkillsPath does not currently offer live online payment gateway checkout through
                    this admission page.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 7 – INTAKE & APPLICATION DEADLINES */}
        <section
          id="intakes-section"
          className="sh-adm-intake-section"
          aria-labelledby="intakes-section-heading"
        >
          <div className="sh-adm-intake-bg" aria-hidden="true">
            <div className="sh-adm-intake-sun-wrap">
              <div className="sh-adm-intake-sun-pulse">
                <span className="sh-adm-intake-sun-core" />
                <span className="sh-adm-intake-sun-arc sh-adm-intake-sun-arc--1" />
                <span className="sh-adm-intake-sun-arc sh-adm-intake-sun-arc--2" />
                <span className="sh-adm-intake-sun-arc sh-adm-intake-sun-arc--3" />
              </div>
            </div>
          </div>

          <div className="sh-adm-intake-container">
            <div className="sh-adm-intake-header">
              <span className="sh-adm-pill sh-adm-intake-pill">
                Intake &amp; Application Deadlines
              </span>
              <h2 id="intakes-section-heading" className="sh-adm-intake-title">
                Find an Available Admission Intake
              </h2>
              <p className="sh-adm-intake-subtitle">
                Application deadlines and intake dates depend on the active offering published by
                the partner institution.
              </p>
            </div>

            {(() => {
              const firstOffering = activeOfferings[0] || null;
              const statusBadge = !activeProgramme
                ? 'Programme Selection Required'
                : activeOfferings.length === 0
                  ? 'Intake Closed / TBA'
                  : 'Open Intake';

              const statusTitle = !activeProgramme
                ? 'Select a Programme to View Available Intakes'
                : activeOfferings.length === 0
                  ? `No Active Intake Currently Open — ${activeProgramme.title}`
                  : `${firstOffering.universityName} · ${firstOffering.intakeLabel}`;

              const statusDesc = !activeProgramme
                ? 'Choose a programme in the Programme Finder above to inspect its active partner institution intake label, application opening date, deadline, commencement date, and study mode.'
                : activeOfferings.length === 0
                  ? `No verified active offering is currently open for ${activeProgramme.title}. You can submit an enquiry below to be notified when the next intake opens or explore other programmes.`
                  : `Showing verified active intake schedule for ${activeProgramme.title}.`;

              const intakeSteps = [
                {
                  label: 'Applications open',
                  value: !activeProgramme
                    ? 'Select programme'
                    : firstOffering
                      ? firstOffering.applicationStartDate || 'TBA'
                      : 'TBA',
                },
                {
                  label: 'Application deadline',
                  value: !activeProgramme
                    ? 'Select programme'
                    : firstOffering
                      ? firstOffering.applicationDeadline || 'TBA'
                      : 'TBA',
                },
                {
                  label: 'Classes commence',
                  value: !activeProgramme
                    ? 'Select programme'
                    : firstOffering
                      ? firstOffering.intakeStartDate || 'TBA'
                      : 'TBA',
                },
                {
                  label: 'Study mode',
                  value: !activeProgramme
                    ? 'Select programme'
                    : firstOffering
                      ? firstOffering.studyMode || 'TBA'
                      : 'TBA',
                },
              ];

              return (
                <div className="sh-adm-intake-wide-card">
                  <div className="sh-adm-intake-wide-top">
                    <div className="sh-adm-intake-wide-status">
                      <span
                        className={`sh-adm-intake-status-badge${
                          !activeProgramme
                            ? ' is-neutral'
                            : activeOfferings.length === 0
                              ? ' is-amber'
                              : ' is-open'
                        }`}
                      >
                        <span className="sh-adm-intake-status-dot" aria-hidden="true" />
                        {statusBadge}
                      </span>
                      <h3 className="sh-adm-intake-wide-heading">{statusTitle}</h3>
                      <p className="sh-adm-intake-wide-desc">{statusDesc}</p>
                    </div>

                    <div className="sh-adm-intake-wide-actions">
                      {!activeProgramme ? (
                        <a href="#programme-finder" className="sh-adm-intake-browse-btn">
                          <span className="sh-adm-intake-browse-btn__shine" aria-hidden="true" />
                          <span className="sh-adm-intake-browse-btn__label">Browse Programmes Above</span>
                          <span className="sh-adm-intake-browse-btn__arrow" aria-hidden="true">
                            <AdmissionIcon name="arrow_forward" />
                          </span>
                        </a>
                      ) : activeOfferings.length === 0 ? (
                        <>
                          <a href="#enquiry-form" className="sh-adm-intake-browse-btn sh-adm-intake-browse-btn--primary">
                            <span className="sh-adm-intake-browse-btn__shine" aria-hidden="true" />
                            <span className="sh-adm-intake-browse-btn__label">Request Intake Update</span>
                            <span className="sh-adm-intake-browse-btn__arrow" aria-hidden="true">
                              <AdmissionIcon name="arrow_forward" />
                            </span>
                          </a>
                          <Link to="/courses" className="sh-adm-intake-browse-btn">
                            <span className="sh-adm-intake-browse-btn__shine" aria-hidden="true" />
                            <span className="sh-adm-intake-browse-btn__label">Explore Other Programmes</span>
                            <span className="sh-adm-intake-browse-btn__arrow" aria-hidden="true">
                              <AdmissionIcon name="arrow_forward" />
                            </span>
                          </Link>
                        </>
                      ) : (
                        <a href="#programme-finder" className="sh-adm-intake-browse-btn">
                          <span className="sh-adm-intake-browse-btn__shine" aria-hidden="true" />
                          <span className="sh-adm-intake-browse-btn__label">Browse Programmes Above</span>
                          <span className="sh-adm-intake-browse-btn__arrow" aria-hidden="true">
                            <AdmissionIcon name="arrow_forward" />
                          </span>
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="sh-adm-intake-steps">
                    {intakeSteps.map((step, idx) => (
                      <div
                        key={step.label}
                        className="sh-adm-intake-step"
                        style={{ '--intake-step-idx': idx }}
                      >
                        <div className="sh-adm-intake-step__bar" aria-hidden="true">
                          <span className="sh-adm-intake-step__fill" />
                        </div>
                        <span className="sh-adm-intake-step__label">{step.label}</span>
                        <span className="sh-adm-intake-step__val">{step.value}</span>
                      </div>
                    ))}
                  </div>

                  {activeOfferings.length > 1 && (
                    <div className="sh-adm-intake-extra">
                      <span className="sh-adm-intake-extra__title">
                        Additional Open Offerings ({activeOfferings.length - 1})
                      </span>
                      <div className="sh-adm-intake-extra__list">
                        {activeOfferings.slice(1).map((off) => (
                          <div key={off.id} className="sh-adm-intake-extra__item">
                            <strong>{off.universityName}</strong> · {off.intakeLabel} · Deadline:{' '}
                            {off.applicationDeadline || 'TBA'} · {off.studyMode}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </section>

        {/* SECTION 8 & 9 – APPLICATION TRACKING & ADMISSION SUPPORT */}
        <TrackingSupportSection trackingHref={trackingHref} />

        {/* SECTION 10 – QUICK ADMISSION ENQUIRY */}
        <AdmissionApplicationForm
          selectedProgramme={selectedProgramme}
          onProgrammeChange={setSelectedProgramme}
        />

        {/* SECTION 11 – FREQUENTLY ASKED QUESTIONS */}
        <AdmissionFaq />

        {/* SECTION 12 – FINAL CALL TO ACTION */}
        <section className="sh-adm-sec--navy" aria-labelledby="final-cta-heading">
          <div className="sh-adm-container sh-adm-container--narrow sh-adm-final-cta">
            <h2 id="final-cta-heading" className="sh-adm-h2">
              Your Next Opportunity Starts With One Step
            </h2>
            <p className="sh-adm-final-cta__lead">
              Explore our programmes, review the admission requirements and begin your application
              when you find the right opportunity.
            </p>
            <div className="sh-adm-final-cta__actions">
              <Link to="/courses" className="sh-adm-btn sh-adm-btn--primary">
                <span>Explore Programmes</span>
              </Link>
              <Link
                to={activeProgramme && hasOpenIntake ? `/apply?course=${encodeURIComponent(activeProgramme.slug)}` : '/apply'}
                className="sh-adm-btn sh-adm-btn--navy-ghost"
              >
                <span>Apply for Admission</span>
              </Link>
              <Link to="/contact" className="sh-adm-btn sh-adm-btn--navy-ghost">
                <span>Contact Us</span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer
        variant="navy"
        brand={ADMISSIONS_FOOTER_BRAND}
        columns={ADMISSIONS_FOOTER_COLUMNS}
      />
    </div>
  );
}
