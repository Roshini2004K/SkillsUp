import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import CourseCompareModal from '../components/programs/CourseCompareModal';
import { usePlatform } from '../context/PlatformContext';
import { submitLead } from '../api/leads';
import { formatCurrencyAmount } from '../services/countryCurrencyService';
import { getFeeListNotice } from '../data/fees.config';
import { coursesService, usePublishedCourses } from '../services/domainServices';
import { useCourseActions } from '../hooks/useCourseActions';
import { navigateFromCardClick } from '../utils/cardNavigation';
import {
  FIELD_META,
  TAG_RANK,
  getBudgetOptions,
  getSemesterCurriculum,
} from '../data/programs';
import {
  LEVEL_LABELS,
  getDefaultCoursePriority,
  getDependentFilterOptions,
  isMbaOrDiplomaCourse,
  matchesTaxonomyFilters,
} from '../utils/programmeTaxonomy';
import {
  COURSE_ADVISOR_PHOTO,
  COURSE_DETAIL_PHOTO,
  COURSE_GRAD_PHOTO,
  COURSE_HERO_BACKDROP,
  getCourseFallbackImage,
  getCourseMedia,
} from '../data/courseMedia';
import { TRENDING_COURSES } from '../data/trendingCourses';
import '../styles/stitchCatalog.css';

const CATALOG_PAGE_SIZE = 6;

const SORT_OPTIONS = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'name', label: 'Programme Name' },
  { value: 'duration', label: 'Duration: Shortest' },
  { value: 'fee-asc', label: 'Tuition: Low to High' },
  { value: 'fee-desc', label: 'Tuition: High to Low' },
];

const CATALOG_FAQS = [
  {
    q: 'What types of qualifications are available on SkillsPath?',
    a: "SkillsPath lists Bachelor's Degrees, Master's Degrees, MBA programmes, Diplomas, Postgraduate Diplomas, Professional Certificates, and Short-Term Skill Courses across multiple academic and professional disciplines.",
  },
  {
    q: 'How can I compare programmes?',
    a: 'Click the Compare button on up to three programme cards to add them to the comparison tray, then select Compare Now to review them side by side.',
  },
  {
    q: 'Where can I find programme eligibility?',
    a: 'Each programme card displays core eligibility guidance where available, and full details appear on the respective Course Details page.',
  },
  {
    q: 'How can I check the fee?',
    a: 'Confirmed tuition schedules for your selected country/region are shown on every programme card and detailed inside each Course Details page.',
  },
  {
    q: 'How do I apply for a programme?',
    a: "Open any programme's Course Details page and select Apply Now to proceed to the SkillsPath Admission Page.",
  },
  {
    q: 'Can I save a programme for later?',
    a: 'Yes. Select Save on any programme card to shortlist it while you browse and compare options.',
  },
];

function SearchIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.6-3.6" />
    </svg>
  );
}

function ArrowRightIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

function ArrowLeftIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19 12H5" />
      <path d="m11 18-6-6 6-6" />
    </svg>
  );
}

function ArrowUpIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 19V5" />
      <path d="m6 11 6-6 6 6" />
    </svg>
  );
}

function TuneIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 6h16M7 12h10M10 18h4" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

function ChevronDownIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function SupportAgentIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 13a8 8 0 0 1 16 0" />
      <rect x="2" y="13" width="4" height="6" rx="1.5" />
      <rect x="18" y="13" width="4" height="6" rx="1.5" />
      <path d="M18 19a4 4 0 0 1-4 3h-2" />
    </svg>
  );
}

function scrollToDirectory() {
  document.getElementById('catalogue-section')?.scrollIntoView({ behavior: 'smooth' });
}

function getEligibilitySummary(field) {
  const full = FIELD_META[field]?.eligibility || "Bachelor's degree in any discipline";
  const firstSentence = full.split('.')[0];
  return firstSentence || full;
}

function getCourseSeatInfo(course) {
  const seedStr = String(course?.slug || course?.id || '0');
  let hash = 0;
  for (let i = 0; i < seedStr.length; i += 1) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
  }

  const totalRaw = Number(course?.totalSeats ?? course?.seatsTotal ?? course?.seats_total);
  const totalSeats = Number.isFinite(totalRaw) && totalRaw > 0 ? totalRaw : [40, 45, 50, 60][hash % 4];

  const leftRaw = Number(course?.seatsLeft ?? course?.seatsAvailable ?? course?.seats_available);
  const seatsLeft =
    Number.isFinite(leftRaw) && leftRaw >= 0
      ? Math.min(totalSeats, leftRaw)
      : 8 + (hash % Math.max(8, Math.floor(totalSeats * 0.35)));

  const fillPercent = Math.max(12, Math.min(95, Math.round(((totalSeats - seatsLeft) / totalSeats) * 100)));
  const intakeLabel = course?.nextIntake || course?.intakeLabel || 'Jan 2027 Intake';

  return {
    totalSeats,
    seatsLeft,
    fillPercent,
    intakeLabel,
    isLow: seatsLeft <= 12,
  };
}

export default function CoursesPage() {
  const navigate = useNavigate();
  const { countryCode, currencyCode } = usePlatform();
  const [searchParams, setSearchParams] = useSearchParams();

  const { courses: catalogCourses, metadata: catalogMeta, loading: catalogLoading, error: catalogError } = usePublishedCourses();

  // Directory filters synced with URL params (?q=, ?programmeLevel=, ?stream=, ?programme=, ?specialization=, ?mode=, plus legacy ?degree=, ?field=)
  const [search, setSearch] = useState(() => searchParams.get('q') || '');
  const [programmeLevel, setProgrammeLevel] = useState(() => {
    const param = searchParams.get('programmeLevel');
    return param && param.trim() ? param.trim() : 'All';
  });
  const [academicStream, setAcademicStream] = useState(() => {
    const param = searchParams.get('stream') || searchParams.get('academicStream');
    return param && param.trim() ? param.trim() : 'All';
  });
  const [programmeFilter, setProgrammeFilter] = useState(() => {
    const param = searchParams.get('programme');
    return param && param.trim() ? param.trim() : 'All';
  });
  const [specializationFilter, setSpecializationFilter] = useState(() => {
    const param = searchParams.get('specialization');
    return param && param.trim() ? param.trim() : 'All';
  });
  const [degreeFilter, setDegreeFilter] = useState(() => {
    const param = searchParams.get('degree') || searchParams.get('qualification');
    return param && param.trim() ? param.trim() : 'All';
  });
  const [selectedField, setSelectedField] = useState(() => {
    const param = searchParams.get('field');
    return param && param.trim() ? param.trim() : 'All';
  });
  const [selectedUniversity, setSelectedUniversity] = useState(() => {
    const param = searchParams.get('university');
    return param && param.trim() ? param.trim() : 'All';
  });
  const [selectedMode, setSelectedMode] = useState(() => {
    const param = searchParams.get('mode') || searchParams.get('learningMode');
    return param && param.trim() ? param.trim() : 'All';
  });
  const [selectedDuration, setSelectedDuration] = useState(() => {
    const param = searchParams.get('duration');
    return param && param.trim() ? param.trim() : 'All';
  });
  const [maxBudget, setMaxBudget] = useState(0);
  const [savedOnly, setSavedOnly] = useState(false);
  const [sortBy, setSortBy] = useState('recommended');
  const [visibleCount, setVisibleCount] = useState(CATALOG_PAGE_SIZE);

  // UI & Modal states
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [syllabusCourse, setSyllabusCourse] = useState(null);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const [advisorName, setAdvisorName] = useState('');
  const [advisorEmail, setAdvisorEmail] = useState('');
  const [advisorPhone, setAdvisorPhone] = useState('');
  const [advisorSubmitting, setAdvisorSubmitting] = useState(false);
  const [advisorError, setAdvisorError] = useState('');
  const [advisorSubmitted, setAdvisorSubmitted] = useState(false);
  const [advisorRef, setAdvisorRef] = useState('');
  const [openFaqIdx, setOpenFaqIdx] = useState(0);

  // Help Me Choose finder states
  const [finderQual, setFinderQual] = useState('All');
  const [finderField, setFinderField] = useState('All');
  const [finderMode, setFinderMode] = useState('All');

  const {
    savedCourses,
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

  const dependentOptions = useMemo(
    () =>
      getDependentFilterOptions(catalogCourses, {
        programmeLevel,
        academicStream,
        programme: programmeFilter,
      }),
    [catalogCourses, programmeLevel, academicStream, programmeFilter]
  );

  useEffect(() => {
    if (academicStream !== 'All' && !dependentOptions.academicStreams.includes(academicStream)) {
      setAcademicStream('All');
    }
  }, [academicStream, dependentOptions.academicStreams]);

  useEffect(() => {
    if (programmeFilter !== 'All' && !dependentOptions.programmes.includes(programmeFilter)) {
      setProgrammeFilter('All');
    }
  }, [programmeFilter, dependentOptions.programmes]);

  useEffect(() => {
    if (specializationFilter !== 'All' && !dependentOptions.specializations.includes(specializationFilter)) {
      setSpecializationFilter('All');
    }
  }, [specializationFilter, dependentOptions.specializations]);

  useEffect(() => {
    if (selectedMode !== 'All' && !dependentOptions.learningModes.includes(selectedMode)) {
      setSelectedMode('All');
    }
  }, [selectedMode, dependentOptions.learningModes]);

  const urlQuery = searchParams.get('q') || '';
  useEffect(() => {
    setSearch((prev) => (prev !== urlQuery ? urlQuery : prev));
  }, [urlQuery]);

  const urlProgrammeLevel = searchParams.get('programmeLevel') || 'All';
  const urlStream = searchParams.get('stream') || searchParams.get('academicStream') || 'All';
  const urlProgramme = searchParams.get('programme') || 'All';
  useEffect(() => {
    if (searchParams.has('programmeLevel')) setProgrammeLevel(urlProgrammeLevel);
    if (searchParams.has('stream') || searchParams.has('academicStream')) setAcademicStream(urlStream);
    if (searchParams.has('programme')) setProgrammeFilter(urlProgramme);
  }, [searchParams, urlProgrammeLevel, urlStream, urlProgramme]);

  useEffect(() => {
    const next = new URLSearchParams();
    if (search.trim()) next.set('q', search.trim());
    if (programmeLevel !== 'All') next.set('programmeLevel', programmeLevel);
    if (academicStream !== 'All') next.set('stream', academicStream);
    if (programmeFilter !== 'All') next.set('programme', programmeFilter);
    if (specializationFilter !== 'All') next.set('specialization', specializationFilter);
    if (selectedMode !== 'All') next.set('mode', selectedMode);
    if (selectedUniversity !== 'All') next.set('university', selectedUniversity);
    if (selectedDuration !== 'All') next.set('duration', selectedDuration);
    if (degreeFilter !== 'All') next.set('degree', degreeFilter);
    if (selectedField !== 'All') next.set('field', selectedField);
    setSearchParams(next, { replace: true });
  }, [
    search,
    programmeLevel,
    academicStream,
    programmeFilter,
    specializationFilter,
    selectedMode,
    selectedUniversity,
    selectedDuration,
    degreeFilter,
    selectedField,
    setSearchParams,
  ]);

  useEffect(() => {
    if (!syllabusCourse && !mobileFiltersOpen && !advisorOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setSyllabusCourse(null);
        setMobileFiltersOpen(false);
        setAdvisorOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [syllabusCourse, mobileFiltersOpen, advisorOpen]);

  const budgetOptions = useMemo(() => getBudgetOptions(currencyCode), [currencyCode]);

  const featuredCourses = useMemo(() => {
    const nonMbaDiploma = catalogCourses.filter((c) => !isMbaOrDiplomaCourse(c));
    const pool = nonMbaDiploma.length > 0 ? nonMbaDiploma : catalogCourses;
    const tagged = pool
      .filter((c) => Boolean(c.tag))
      .sort(
        (a, b) =>
          getDefaultCoursePriority(a) - getDefaultCoursePriority(b) ||
          (TAG_RANK[a.tag] ?? 9) - (TAG_RANK[b.tag] ?? 9) ||
          a.id - b.id
      );
    if (tagged.length >= 3) return tagged.slice(0, 4);
    return pool
      .slice()
      .sort((a, b) => getDefaultCoursePriority(a) - getDefaultCoursePriority(b) || a.id - b.id)
      .slice(0, Math.min(3, pool.length));
  }, [catalogCourses]);

  const activeFeatured =
    featuredCourses[featuredIndex % Math.max(1, featuredCourses.length)] ||
    featuredCourses[0] ||
    catalogCourses[0];

  const resetAllFilters = () => {
    setSearch('');
    setProgrammeLevel('All');
    setAcademicStream('All');
    setProgrammeFilter('All');
    setSpecializationFilter('All');
    setDegreeFilter('All');
    setSelectedField('All');
    setSelectedUniversity('All');
    setSelectedMode('All');
    setSelectedDuration('All');
    setMaxBudget(0);
    setSavedOnly(false);
    setSortBy('recommended');
  };

  const handleModeGoal = () => {
    setSelectedMode('Online');
    scrollToDirectory();
  };

  const filteredCourses = useMemo(() => {
    const q = search.trim().toLowerCase();
    const tokens = q ? q.split(/\s+/) : [];

    const list = catalogCourses.filter((course) => {
      if (
        !matchesTaxonomyFilters(course, {
          programmeLevel,
          academicStream,
          programme: programmeFilter,
          specialization: specializationFilter,
          learningMode: selectedMode,
          university: selectedUniversity,
          duration: selectedDuration,
          legacyDegree: degreeFilter,
          legacyField: selectedField,
        })
      ) {
        return false;
      }
      if (maxBudget > 0) {
        const fee = coursesService.getCoursePriceForCountry(course, countryCode).totalFee;
        if (fee > maxBudget) return false;
      }
      if (savedOnly && !isWishlisted(course.slug)) return false;
      if (tokens.length > 0) {
        const blob = `${course.title} ${course.university} ${course.field} ${course.academicStream} ${course.programmeLevel} ${course.programme} ${course.specialization} ${course.degree} ${course.level} ${course.tagline}`.toLowerCase();
        if (!tokens.every((t) => blob.includes(t))) return false;
      }
      return true;
    });

    const getFee = (c) => coursesService.getCoursePriceForCountry(c, countryCode).totalFee;

    return [...list].sort((a, b) => {
      if (sortBy === 'name') return a.title.localeCompare(b.title);
      if (sortBy === 'duration') return a.months - b.months || getFee(a) - getFee(b);
      if (sortBy === 'fee-asc') return getFee(a) - getFee(b);
      if (sortBy === 'fee-desc') return getFee(b) - getFee(a);
      const prioDiff = getDefaultCoursePriority(a) - getDefaultCoursePriority(b);
      if (prioDiff !== 0) return prioDiff;
      const rankA = TAG_RANK[a.tag] ?? 9;
      const rankB = TAG_RANK[b.tag] ?? 9;
      return rankA - rankB || a.id - b.id;
    });
  }, [
    catalogCourses,
    countryCode,
    programmeLevel,
    academicStream,
    programmeFilter,
    specializationFilter,
    degreeFilter,
    maxBudget,
    isWishlisted,
    savedOnly,
    search,
    selectedDuration,
    selectedField,
    selectedMode,
    selectedUniversity,
    sortBy,
  ]);

  const finderMatches = useMemo(() => {
    return catalogCourses.filter((course) =>
      matchesTaxonomyFilters(course, {
        programmeLevel: finderQual,
        academicStream: finderField,
        learningMode: finderMode,
      })
    );
  }, [catalogCourses, finderField, finderMode, finderQual]);

  const applyFinderToDirectory = () => {
    setProgrammeLevel(finderQual);
    setAcademicStream(finderField);
    setSelectedMode(finderMode);
    setDegreeFilter('All');
    setSelectedField('All');
    scrollToDirectory();
  };

  useEffect(() => {
    setVisibleCount(CATALOG_PAGE_SIZE);
  }, [
    programmeLevel,
    academicStream,
    programmeFilter,
    specializationFilter,
    degreeFilter,
    selectedField,
    selectedUniversity,
    selectedMode,
    selectedDuration,
    maxBudget,
    savedOnly,
    search,
    sortBy,
  ]);

  const visibleCourses = useMemo(
    () => filteredCourses.slice(0, visibleCount),
    [filteredCourses, visibleCount]
  );

  const allCoursesVisible = visibleCourses.length >= filteredCourses.length;
  const remainingCoursesCount = Math.max(0, filteredCourses.length - visibleCourses.length);
  const catalogProgressPercent =
    filteredCourses.length > 0
      ? Math.min(100, (visibleCourses.length / filteredCourses.length) * 100)
      : 0;

  const handleToggleShowMore = () => {
    if (allCoursesVisible) {
      setVisibleCount(CATALOG_PAGE_SIZE);
      scrollToDirectory();
    } else {
      setVisibleCount((prev) => Math.min(prev + CATALOG_PAGE_SIZE, filteredCourses.length));
    }
  };

  const compareCourses = useMemo(
    () =>
      compareIds
        .map((id) => catalogCourses.find((course) => course.id === id))
        .filter(Boolean),
    [catalogCourses, compareIds]
  );

  const activeChips = useMemo(() => {
    const chips = [];
    if (search.trim()) {
      chips.push({ key: 'q', label: `Search: "${search.trim()}"`, clear: () => setSearch('') });
    }
    if (programmeLevel !== 'All') {
      chips.push({
        key: 'level',
        label: `Level: ${programmeLevel}`,
        clear: () => setProgrammeLevel('All'),
      });
    }
    if (academicStream !== 'All') {
      chips.push({
        key: 'stream',
        label: `Stream: ${academicStream}`,
        clear: () => setAcademicStream('All'),
      });
    }
    if (programmeFilter !== 'All') {
      chips.push({
        key: 'prog',
        label: `Programme: ${programmeFilter}`,
        clear: () => setProgrammeFilter('All'),
      });
    }
    if (specializationFilter !== 'All') {
      chips.push({
        key: 'spec',
        label: `Specialization: ${specializationFilter}`,
        clear: () => setSpecializationFilter('All'),
      });
    }
    if (degreeFilter !== 'All') {
      chips.push({
        key: 'deg',
        label: degreeFilter,
        clear: () => setDegreeFilter('All'),
      });
    }
    if (selectedField !== 'All') {
      chips.push({ key: 'field', label: selectedField, clear: () => setSelectedField('All') });
    }
    if (selectedUniversity !== 'All') {
      chips.push({ key: 'uni', label: selectedUniversity, clear: () => setSelectedUniversity('All') });
    }
    if (selectedMode !== 'All') {
      chips.push({
        key: 'mode',
        label: `Mode: ${selectedMode}`,
        clear: () => setSelectedMode('All'),
      });
    }
    if (selectedDuration !== 'All') {
      chips.push({
        key: 'dur',
        label: `${selectedDuration} Months`,
        clear: () => setSelectedDuration('All'),
      });
    }
    if (maxBudget > 0) {
      chips.push({
        key: 'budget',
        label: `Up to ${formatCurrencyAmount(maxBudget, countryCode)}`,
        clear: () => setMaxBudget(0),
      });
    }
    if (savedOnly) {
      chips.push({
        key: 'saved',
        label: `Saved (${savedCourses.length})`,
        clear: () => setSavedOnly(false),
      });
    }
    return chips;
  }, [
    countryCode,
    programmeLevel,
    academicStream,
    programmeFilter,
    specializationFilter,
    degreeFilter,
    maxBudget,
    savedOnly,
    search,
    selectedDuration,
    selectedField,
    selectedMode,
    selectedUniversity,
    savedCourses.length,
  ]);

  const syllabusModules = useMemo(
    () => (syllabusCourse ? getSemesterCurriculum(syllabusCourse) : []),
    [syllabusCourse]
  );

  const goalCards = [
    {
      title: 'Advance My Career',
      desc: 'Strengthen your leadership, analytical, and domain skills across degrees, diplomas, and certificates.',
      image: COURSE_DETAIL_PHOTO,
      fallback: COURSE_HERO_BACKDROP,
      actionLabel: 'Explore career-focused programmes',
      onClick: () => {
        resetAllFilters();
        setSortBy('recommended');
        scrollToDirectory();
      },
    },
    {
      title: 'Earn a Qualification',
      desc: `Explore ${catalogMeta.qualifications.join(', ')} programmes from listed partner institutions.`,
      image: COURSE_GRAD_PHOTO,
      fallback: COURSE_DETAIL_PHOTO,
      actionLabel: 'View all qualifications',
      onClick: () => {
        resetAllFilters();
        scrollToDirectory();
      },
    },
    {
      title: 'Build a Specialisation',
      desc: 'Filter by subject areas across business, technology, AI, finance, healthcare, design, education, and law.',
      image: '/images/trending/data-analytics.webp',
      fallback: COURSE_GRAD_PHOTO,
      actionLabel: 'Explore subject areas',
      onClick: () => {
        resetAllFilters();
        scrollToDirectory();
      },
    },
    {
      title: 'Study Flexibly',
      desc: 'Balance structured 100% online learning alongside work and personal commitments.',
      image: COURSE_ADVISOR_PHOTO,
      fallback: COURSE_HERO_BACKDROP,
      actionLabel: 'Filter online programmes',
      onClick: handleModeGoal,
    },
  ];

  const renderFilterFields = (idPrefix) => (
    <div className="sh-cat-filter-stack">
      <div className="sh-cat-field">
        <label htmlFor={`${idPrefix}-level`}>Programme Level</label>
        <select
          id={`${idPrefix}-level`}
          className="sh-cat-select"
          value={programmeLevel}
          onChange={(e) => setProgrammeLevel(e.target.value)}
        >
          <option value="All">All Levels</option>
          {dependentOptions.programmeLevels.map((lvl) => (
            <option key={lvl} value={lvl}>
              {LEVEL_LABELS[lvl] || lvl}
            </option>
          ))}
        </select>
      </div>

      <div className="sh-cat-field">
        <label htmlFor={`${idPrefix}-stream`}>Academic Stream</label>
        <select
          id={`${idPrefix}-stream`}
          className="sh-cat-select"
          value={academicStream}
          onChange={(e) => setAcademicStream(e.target.value)}
        >
          <option value="All">All Streams</option>
          {dependentOptions.academicStreams.map((stream) => (
            <option key={stream} value={stream}>
              {stream}
            </option>
          ))}
        </select>
      </div>

      <div className="sh-cat-field">
        <label htmlFor={`${idPrefix}-prog`}>Programme</label>
        <select
          id={`${idPrefix}-prog`}
          className="sh-cat-select"
          value={programmeFilter}
          onChange={(e) => setProgrammeFilter(e.target.value)}
        >
          <option value="All">All Programmes</option>
          {dependentOptions.programmes.map((prog) => (
            <option key={prog} value={prog}>
              {prog}
            </option>
          ))}
        </select>
      </div>

      <div className="sh-cat-field">
        <label htmlFor={`${idPrefix}-spec`}>Specialization</label>
        <select
          id={`${idPrefix}-spec`}
          className="sh-cat-select"
          value={specializationFilter}
          onChange={(e) => setSpecializationFilter(e.target.value)}
        >
          <option value="All">All Specializations</option>
          {dependentOptions.specializations.map((spec) => (
            <option key={spec} value={spec}>
              {spec}
            </option>
          ))}
        </select>
      </div>

      <div className="sh-cat-field">
        <label htmlFor={`${idPrefix}-inst`}>Institution</label>
        <select
          id={`${idPrefix}-inst`}
          className="sh-cat-select"
          value={selectedUniversity}
          onChange={(e) => setSelectedUniversity(e.target.value)}
        >
          <option value="All">All Institutions</option>
          {dependentOptions.universities.map((uni) => (
            <option key={uni} value={uni}>
              {uni}
            </option>
          ))}
        </select>
      </div>

      <div className="sh-cat-field">
        <label htmlFor={`${idPrefix}-mode`}>Learning Mode</label>
        <select
          id={`${idPrefix}-mode`}
          className="sh-cat-select"
          value={selectedMode}
          onChange={(e) => setSelectedMode(e.target.value)}
        >
          <option value="All">All Modes</option>
          {dependentOptions.learningModes.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>

      <div className="sh-cat-field">
        <label htmlFor={`${idPrefix}-dur`}>Duration</label>
        <select
          id={`${idPrefix}-dur`}
          className="sh-cat-select"
          value={selectedDuration}
          onChange={(e) => setSelectedDuration(e.target.value)}
        >
          <option value="All">Any Duration</option>
          {dependentOptions.durations.map((months) => (
            <option key={months} value={String(months)}>
              {months} Months
            </option>
          ))}
        </select>
      </div>

      <div className="sh-cat-field">
        <label htmlFor={`${idPrefix}-budget`}>Tuition Budget</label>
        <select
          id={`${idPrefix}-budget`}
          className="sh-cat-select"
          value={maxBudget}
          onChange={(e) => setMaxBudget(Number(e.target.value))}
        >
          {budgetOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <label className="sh-cat-shortlist-toggle">
        <span className="sh-cat-shortlist-left">
          <input
            type="checkbox"
            checked={savedOnly}
            onChange={(e) => setSavedOnly(e.target.checked)}
          />
          <span>Saved programmes only</span>
        </span>
        <span className="sh-cat-shortlist-count">{savedCourses.length}</span>
      </label>
    </div>
  );

  const activeFeaturedMedia = getCourseMedia(activeFeatured);

  const heroVideoRef = useRef(null);

  useEffect(() => {
    const el = heroVideoRef.current;
    if (!el) return;
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (reducedMotion) {
      el.pause();
    }
  }, []);

  const popularHeroCourses = useMemo(() => {
    const trendingSlugs = new Set(TRENDING_COURSES.map((t) => t.slug));
    const nonMbaDiploma = catalogCourses.filter((c) => !isMbaOrDiplomaCourse(c));
    const prioritized = [
      ...nonMbaDiploma.filter((c) => trendingSlugs.has(c.slug)),
      ...nonMbaDiploma.filter((c) => !trendingSlugs.has(c.slug)),
    ];
    return prioritized.slice(0, 4);
  }, [catalogCourses]);

  return (
    <div className="sp-shell">
      <Header alwaysSolid />

      <main id="main-content" className="sh-cat-root">
        {/* SECTION 1 — COURSE CATALOG DISCOVERY BANNER */}
        <section className="sh-cat-hero" aria-labelledby="catalog-hero-heading">
          <div className="sh-cat-hero__bg" aria-hidden="true" />
          <div className="sh-cat-container sh-cat-hero__inner">
            <div className="sh-cat-hero__grid">
              <div className="sh-cat-hero__left">
                <div className="sh-cat-hero__badge">
                  <span className="sh-cat-hero__badge-dot" aria-hidden="true" />
                  <span>Course &amp; Programme Directory</span>
                </div>

                <h1 id="catalog-hero-heading" className="sh-cat-hero__title">
                  Accredited Programmes Built for{' '}
                  <span className="sh-cat-hero__title-highlight">Ambitious Careers.</span>
                </h1>

                <p className="sh-cat-hero__lead">
                  Compare {catalogCourses.length} flexible degrees, diplomas, and executive
                  certificates from {catalogMeta.universities.length} partner
                  institutions—built for professionals ready for their next step.
                </p>

                <form
                  className="sh-cat-hero__form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    scrollToDirectory();
                  }}
                >
                  <div className="sh-cat-hero__input-wrap">
                    <SearchIcon className="sh-cat-hero__input-ic" />
                    <label htmlFor="hero-search-input" className="pg-sr-only">
                      Search by programme, subject or institution
                    </label>
                    <input
                      id="hero-search-input"
                      type="search"
                      className="sh-cat-hero__input"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search degree, certificate, subject or institution..."
                    />
                  </div>
                  <button type="submit" className="sh-cat-hero__submit">
                    <span>Browse Programmes</span>
                    <ArrowRightIcon />
                  </button>
                </form>

                {popularHeroCourses.length > 0 && (
                  <div className="sh-cat-shortcuts" role="group" aria-label="Popular courses">
                    <span className="sh-cat-shortcuts__label">Popular Courses</span>
                    {popularHeroCourses.map((course) => (
                      <button
                        key={course.id || course.slug}
                        type="button"
                        className={`sh-cat-shortcut-btn${search === course.title ? ' is-active' : ''}`}
                        onClick={() => {
                          setSearch(course.title);
                          scrollToDirectory();
                        }}
                      >
                        {course.title}
                      </button>
                    ))}
                  </div>
                )}

                <dl className="sh-cat-hero__stats">
                  <div className="sh-cat-hero__stat">
                    <dt>Programmes Listed</dt>
                    <dd>{catalogCourses.length}</dd>
                  </div>
                  <div className="sh-cat-hero__stat">
                    <dt>Academic Disciplines</dt>
                    <dd>{catalogMeta.fields.length}</dd>
                  </div>
                  <div className="sh-cat-hero__stat">
                    <dt>Partner Institutions</dt>
                    <dd>{catalogMeta.universities.length}</dd>
                  </div>
                </dl>
              </div>

              <div className="sh-cat-hero__visual">
                <div className="sh-cat-hero__visual-frame">
                  <video
                    ref={heroVideoRef}
                    src="/videos/learning-hub.mp4"
                    poster="/images/courses/catalog-banner-hero.jpg"
                    autoPlay
                    loop
                    muted
                    playsInline
                    preload="metadata"
                    aria-label="Animated overview of SkillsPath online learning programmes"
                  />
                  <div className="sh-cat-hero__float-card">
                    <span className="sh-cat-hero__float-dot" aria-hidden="true" />
                    <div className="sh-cat-hero__float-text">
                      <strong>100% Online</strong>
                      <span>Flexible intakes · Verified tuition schedules</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2 — EXPLORE BY YOUR GOAL */}
        <section className="sh-cat-goals" aria-labelledby="goals-heading">
          <div className="sh-cat-container">
            <div className="sh-cat-sec-head">
              <span className="sh-cat-eyebrow">Explore by Your Goal</span>
              <h2 id="goals-heading" className="sh-cat-sec-h2">
                Discover Programmes Aligned With Your Direction.
              </h2>
            </div>

            <div className="sh-cat-goals__grid">
              {goalCards.map((card) => (
                <article key={card.title} className="sh-cat-goal-card">
                  <div>
                    <img
                      src={card.image}
                      alt={card.title}
                      className="sh-cat-goal-card__img"
                      loading="lazy"
                      onError={(e) => {
                        if (e.currentTarget.dataset.fallbackApplied === '1') return;
                        e.currentTarget.dataset.fallbackApplied = '1';
                        e.currentTarget.src = card.fallback;
                      }}
                    />
                    <div className="sh-cat-goal-card__body">
                      <h3>{card.title}</h3>
                      <p>{card.desc}</p>
                    </div>
                  </div>
                  <div className="sh-cat-goal-card__foot">
                    <button type="button" className="sh-cat-goal-link" onClick={card.onClick}>
                      <span>{card.actionLabel}</span>
                      <ArrowRightIcon />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 3 — FEATURED PROGRAMMES CAROUSEL */}
        {activeFeatured && (
          <section id="featured-section" className="sh-cat-featured" aria-labelledby="featured-heading">
            <div className="sh-cat-container">
              <div className="sh-cat-featured__head">
                <div>
                  <span className="sh-cat-eyebrow">Featured Programmes</span>
                  <h2 id="featured-heading" className="sh-cat-sec-h2" style={{ marginBottom: 0 }}>
                    Highlighted Academic Pathways.
                  </h2>
                </div>

                <div className="sh-cat-carousel-nav">
                  <button
                    type="button"
                    id="carousel-prev"
                    className="sh-cat-round-btn"
                    aria-label="Previous featured programme"
                    onClick={() =>
                      setFeaturedIndex(
                        (prev) => (prev - 1 + featuredCourses.length) % featuredCourses.length
                      )
                    }
                  >
                    <ArrowLeftIcon />
                  </button>
                  <button
                    type="button"
                    id="carousel-next"
                    className="sh-cat-round-btn"
                    aria-label="Next featured programme"
                    onClick={() => setFeaturedIndex((prev) => (prev + 1) % featuredCourses.length)}
                  >
                    <ArrowRightIcon />
                  </button>
                </div>
              </div>

              <div
                className="sh-cat-feat-card"
                onClick={(e) => navigateFromCardClick(e, navigate, `/courses/${activeFeatured.slug}`)}
              >
                <div className="sh-cat-feat-card__media">
                  <img
                    src={activeFeaturedMedia.image}
                    alt={activeFeatured.title}
                    onError={(e) => {
                      if (e.currentTarget.dataset.fallbackApplied === '1') return;
                      e.currentTarget.dataset.fallbackApplied = '1';
                      e.currentTarget.src = getCourseFallbackImage(activeFeatured);
                    }}
                  />
                </div>

                <div className="sh-cat-feat-card__body">
                  <div>
                    <div className="sh-cat-feat-card__meta">
                      <span className="sh-cat-pill-soft">
                        {activeFeatured.degree || activeFeatured.level}
                      </span>
                      <span className="sh-cat-inst-label">{activeFeatured.university}</span>
                    </div>

                    <h3 className="sh-cat-feat-card__title">
                      <Link to={`/courses/${activeFeatured.slug}`}>{activeFeatured.title}</Link>
                    </h3>
                    <p className="sh-cat-feat-card__desc">{activeFeatured.tagline}</p>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <dl className="sh-cat-feat-specs">
                      <div>
                        <dt>Duration</dt>
                        <dd>{activeFeatured.months} Months</dd>
                      </div>
                      <div>
                        <dt>Learning Mode</dt>
                        <dd>{activeFeatured.hybrid ? 'Online / Blended' : '100% Online'}</dd>
                      </div>
                      <div>
                        <dt>Seats Available</dt>
                        <dd>{getCourseSeatInfo(activeFeatured).seatsLeft} of {getCourseSeatInfo(activeFeatured).totalSeats} left</dd>
                      </div>
                    </dl>

                    <div className="sh-cat-feat-card__foot">
                      <Link
                        to={`/courses/${activeFeatured.slug}`}
                        className="sh-cat-btn-primary"
                      >
                        <span>View Programme</span>
                        <ArrowRightIcon />
                      </Link>

                      <div
                        className="sh-cat-carousel-dots"
                        role="tablist"
                        aria-label="Featured programme slides"
                      >
                        {featuredCourses.map((fc, idx) => (
                          <button
                            key={fc.id}
                            type="button"
                            role="tab"
                            aria-label={`Slide ${idx + 1}: ${fc.title}`}
                            aria-selected={idx === featuredIndex % featuredCourses.length}
                            className={`sh-cat-dot-btn${
                              idx === featuredIndex % featuredCourses.length ? ' is-active' : ''
                            }`}
                            onClick={() => setFeaturedIndex(idx)}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* SECTION 4 & 5 — PROGRAMME DIRECTORY: SIDEBAR + 2-COLUMN CARDS GRID */}
        <section id="catalogue-section" className="sh-cat-directory" aria-labelledby="directory-heading">
          <div className="sh-cat-container">
            <div className="sh-cat-directory__head">
              <div className="sh-cat-directory__head-copy">
                <span className="sh-cat-eyebrow">Programme Directory</span>
                <h2 id="directory-heading" className="sh-cat-sec-h2">
                  Explore All Programmes
                </h2>
                <p className="sh-cat-sec-lead">
                  Discover programmes that match your interests, qualifications and learning
                  preferences.
                </p>
              </div>

              <button
                type="button"
                className="sh-cat-mobile-filter-btn"
                aria-expanded={mobileFiltersOpen}
                aria-controls="mobile-filter-drawer"
                onClick={() => setMobileFiltersOpen(true)}
              >
                <TuneIcon />
                <span>Filters</span>
              </button>
            </div>

            <div className="sh-cat-dir-layout">
              <aside className="sh-cat-sidebar" aria-label="Filter programmes">
                <div className="sh-cat-sidebar__head">
                  <h3>Filters</h3>
                  <button type="button" className="sh-cat-clear-link" onClick={resetAllFilters}>
                    Clear all
                  </button>
                </div>
                {renderFilterFields('desktop')}
              </aside>

              <div className="sh-cat-results">
                <div className="sh-cat-dir-toolbar">
                  <div className="sh-cat-dir-search-wrap">
                    <SearchIcon className="sh-cat-dir-search-ic" />
                    <label htmlFor="cat-search-input" className="pg-sr-only">
                      Filter programmes by keyword
                    </label>
                    <input
                      id="cat-search-input"
                      type="search"
                      className="sh-cat-dir-search-input"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Filter by degree, certificate, programme, subject or institution..."
                    />
                  </div>

                  <div className="sh-cat-dir-toolbar__right">
                    <span id="results-count" className="sh-cat-results-count">
                      {visibleCourses.length < filteredCourses.length
                        ? `Showing ${visibleCourses.length} of ${filteredCourses.length} programmes`
                        : `Showing ${filteredCourses.length} ${filteredCourses.length === 1 ? 'programme' : 'programmes'}`}
                    </span>

                    <div className="sh-cat-dir-sort">
                      <label htmlFor="cat-sort">Sort:</label>
                      <select
                        id="cat-sort"
                        className="sh-cat-sort-pill"
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                      >
                        {SORT_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {activeChips.length > 0 && (
                  <div className="sh-cat-chip-row" aria-label="Active filters">
                    {activeChips.map((chip) => (
                      <button
                        key={chip.key}
                        type="button"
                        className="sh-cat-active-chip"
                        onClick={chip.clear}
                      >
                        <span>{chip.label}</span>
                        <span aria-hidden="true">×</span>
                      </button>
                    ))}
                    <button type="button" className="sh-cat-clear-link" onClick={resetAllFilters}>
                      Clear all
                    </button>
                  </div>
                )}

                {compareNotice && (
                  <div className="sh-cat-alert" role="status">
                    <span>{compareNotice}</span>
                    <button type="button" onClick={dismissCompareNotice}>
                      Dismiss
                    </button>
                  </div>
                )}

                <p className="sh-cat-fee-notice">{getFeeListNotice(currencyCode)}</p>

                {catalogError && (
                  <div className="sh-cat-empty" role="alert" style={{ borderColor: '#fca5a5', background: '#fef2f2' }}>
                    <div>
                      <h3 style={{ color: '#991b1b' }}>Unable to load programmes</h3>
                      <p style={{ color: '#7f1d1d' }}>{catalogError}</p>
                    </div>
                  </div>
                )}

                {catalogLoading && catalogCourses.length === 0 ? (
                  <div className="sh-cat-empty">
                    <div>
                      <h3>Loading programmes from database...</h3>
                    </div>
                  </div>
                ) : filteredCourses.length === 0 ? (
                  <div className="sh-cat-empty">
                    <span className="sh-cat-empty__ic" aria-hidden="true">
                      <SearchIcon />
                    </span>
                    <div>
                      <h3>No matching programmes found</h3>
                      <p>
                        Try adjusting your search keywords or clearing active filters to view all{' '}
                        {catalogCourses.length} programmes.
                      </p>
                    </div>
                    <button type="button" className="sh-cat-btn-primary" onClick={resetAllFilters}>
                      Clear All Filters
                    </button>
                  </div>
                ) : (
                  <>
                    <div id="course-cards-grid" className="sh-cat-dir-grid">
                      {visibleCourses.map((course) => {
                      const pricing = coursesService.getCoursePriceForCountry(course, countryCode);
                      const saved = isWishlisted(course.slug);
                      const compared = isCompared(course.id);
                      const media = getCourseMedia(course);
                      const seatInfo = getCourseSeatInfo(course);
                      const detailUrl = `/courses/${course.slug}`;

                      return (
                        <article
                          key={course.id}
                          className="sh-cat-dir-card"
                          onClick={(e) => navigateFromCardClick(e, navigate, detailUrl)}
                        >
                          <div>
                            <div className="sh-cat-dir-card__media">
                              <img
                                src={media.image}
                                alt={course.title}
                                loading="lazy"
                                decoding="async"
                                onError={(e) => {
                                  if (e.currentTarget.dataset.fallbackApplied === '1') return;
                                  e.currentTarget.dataset.fallbackApplied = '1';
                                  e.currentTarget.src = getCourseFallbackImage(course);
                                }}
                              />
                              <span className="sh-cat-dir-card__qual">
                                {course.degree || course.level}
                              </span>
                              {course.tag && (
                                <span className="sh-cat-dir-card__tag">{course.tag}</span>
                              )}
                            </div>

                            <div className="sh-cat-dir-card__body">
                              <span className="sh-cat-dir-card__inst">{course.university}</span>
                              <h3 className="sh-cat-dir-card__title">
                                <Link to={detailUrl}>{course.title}</Link>
                              </h3>
                              <p className="sh-cat-dir-card__desc">{course.tagline}</p>

                              <dl className="sh-cat-dir-card__specs">
                                <div>
                                  <dt>Duration</dt>
                                  <dd>{course.months} Months</dd>
                                </div>
                                <div>
                                  <dt>Mode</dt>
                                  <dd>{course.hybrid ? 'Online / Blended' : '100% Online'}</dd>
                                </div>
                                <div>
                                  <dt>Specialisation</dt>
                                  <dd>{course.field}</dd>
                                </div>
                                {pricing?.totalFee > 0 && (
                                  <div>
                                    <dt>Tuition Fee</dt>
                                    <dd>{formatCurrencyAmount(pricing.totalFee, countryCode)}</dd>
                                  </div>
                                )}
                              </dl>

                              <div
                                className={`sh-cat-dir-card__seats${seatInfo.isLow ? ' is-low' : ''}`}
                                aria-label={`${seatInfo.seatsLeft} seats available out of ${seatInfo.totalSeats} for ${seatInfo.intakeLabel}`}
                              >
                                <div className="sh-cat-dir-card__seats-row">
                                  <span className="sh-cat-dir-card__seats-label">
                                    <span className="sh-cat-dir-card__seats-dot" aria-hidden="true" />
                                    <strong>{seatInfo.seatsLeft} seats left</strong> of {seatInfo.totalSeats}
                                  </span>
                                  <span className="sh-cat-dir-card__intake">{seatInfo.intakeLabel}</span>
                                </div>
                                <div className="sh-cat-dir-card__seats-track" aria-hidden="true">
                                  <span
                                    className="sh-cat-dir-card__seats-fill"
                                    style={{ width: `${seatInfo.fillPercent}%` }}
                                  />
                                </div>
                              </div>

                              {getEligibilitySummary(course.field) && (
                                <p className="sh-cat-dir-card__elig">
                                  <strong>Eligibility:</strong> {getEligibilitySummary(course.field)}
                                </p>
                              )}

                              <button
                                type="button"
                                className="sh-cat-dir-card__syllabus-link"
                                onClick={() => setSyllabusCourse(course)}
                              >
                                Preview syllabus outline
                              </button>
                            </div>
                          </div>

                          <div className="sh-cat-dir-card__foot">
                            <Link to={detailUrl} className="sh-cat-dir-card__cta">
                              <span>View Details</span>
                              <ArrowRightIcon />
                            </Link>
                            <button
                              type="button"
                              aria-pressed={saved}
                              className={`sh-cat-dir-action-pill${saved ? ' is-active' : ''}`}
                              onClick={() => toggleWishlist(course.slug)}
                            >
                              {saved ? 'Saved' : 'Save'}
                            </button>
                            <button
                              type="button"
                              aria-pressed={compared}
                              className={`sh-cat-dir-action-pill${compared ? ' is-active' : ''}`}
                              onClick={() => toggleCompare(course.id)}
                            >
                              {compared ? 'Comparing' : 'Compare'}
                            </button>
                          </div>
                        </article>
                      );
                    })}
                    </div>

                    {filteredCourses.length > CATALOG_PAGE_SIZE && (
                      <div className="sh-cat-show-more">
                        <div className="sh-cat-show-more__info">
                          <p className="sh-cat-show-more__text">
                            Showing {visibleCourses.length} of {filteredCourses.length} programmes
                          </p>
                          <div className="sh-cat-show-more__track" aria-hidden="true">
                            <span
                              className="sh-cat-show-more__fill"
                              style={{ width: `${catalogProgressPercent}%` }}
                            />
                          </div>
                        </div>
                        <button
                          type="button"
                          className={`sh-cat-show-more__btn${allCoursesVisible ? ' is-expanded' : ''}`}
                          onClick={handleToggleShowMore}
                        >
                          <span>
                            {allCoursesVisible
                              ? 'Show Less'
                              : `Show More (${Math.min(CATALOG_PAGE_SIZE, remainingCoursesCount)} more)`}
                          </span>
                          <ChevronDownIcon className="sh-cat-show-more__chev" />
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 7 — HELP ME CHOOSE INTERACTIVE FINDER */}
        <section id="help-choose" className="sh-cat-finder" aria-labelledby="finder-heading">
          <div className="sh-cat-container">
            <div className="sh-cat-sec-head">
              <span className="sh-cat-eyebrow">Simple Programme Finder</span>
              <h2 id="finder-heading" className="sh-cat-sec-h2">
                Not Sure Which Programme Is Right for You?
              </h2>
              <p className="sh-cat-sec-lead">
                Select three preferences below to filter matching programmes from our catalogue.
              </p>
            </div>

            <div className="sh-cat-finder__card">
              <div className="sh-cat-finder__cols">
                <div>
                  <span className="sh-cat-finder__step">Step 1</span>
                  <label htmlFor="finder-qual" className="sh-cat-finder__label">
                    Choose your qualification
                  </label>
                  <select
                    id="finder-qual"
                    className="sh-cat-select"
                    value={finderQual}
                    onChange={(e) => setFinderQual(e.target.value)}
                  >
                    <option value="All">Any Level</option>
                    {(catalogMeta.programmeLevels || []).map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {LEVEL_LABELS[lvl] || lvl}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="sh-cat-finder__step">Step 2</span>
                  <label htmlFor="finder-interest" className="sh-cat-finder__label">
                    Select your academic stream
                  </label>
                  <select
                    id="finder-interest"
                    className="sh-cat-select"
                    value={finderField}
                    onChange={(e) => setFinderField(e.target.value)}
                  >
                    <option value="All">Any Academic Stream</option>
                    {(catalogMeta.academicStreams || []).map((stream) => (
                      <option key={stream} value={stream}>
                        {stream}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="sh-cat-finder__step">Step 3</span>
                  <label htmlFor="finder-mode" className="sh-cat-finder__label">
                    Preferred learning mode
                  </label>
                  <select
                    id="finder-mode"
                    className="sh-cat-select"
                    value={finderMode}
                    onChange={(e) => setFinderMode(e.target.value)}
                  >
                    <option value="All">Any Learning Mode</option>
                    {(catalogMeta.learningModes || []).map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="sh-cat-finder__bar">
                <div>
                  <span className="sh-cat-finder__result-label">Matching Programmes</span>
                  <p className="sh-cat-finder__result-text">
                    {finderMatches.length}{' '}
                    {finderMatches.length === 1 ? 'programme matches' : 'programmes match'} your
                    current selection.
                  </p>
                </div>
                <button type="button" className="sh-cat-btn-primary" onClick={applyFinderToDirectory}>
                  <span>Show in Catalogue</span>
                  <ArrowUpIcon />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 8 — ADMISSIONS SUPPORT NAVY CARD */}
        <section id="admissions-support" className="sh-cat-support" aria-labelledby="support-heading">
          <div className="sh-cat-container">
            <div className="sh-cat-support__card">
              <div className="sh-cat-support__copy">
                <span className="sh-cat-support__pill">Admissions Support</span>
                <h2 id="support-heading">Have Questions Before You Apply?</h2>
                <p>
                  Speak with an admissions advisor for guidance on programme structure, eligibility
                  criteria, or application steps.
                </p>
                <div className="sh-cat-support__actions">
                  <button
                    type="button"
                    className="sh-cat-btn-primary"
                    onClick={() => {
                      setAdvisorSubmitted(false);
                      setAdvisorOpen(true);
                    }}
                  >
                    <SupportAgentIcon />
                    <span>Talk to an Advisor</span>
                  </button>
                  <Link to="/admissions" className="sh-cat-support__btn-secondary">
                    <span>Explore Admission Process</span>
                    <ArrowRightIcon />
                  </Link>
                </div>
              </div>

              <div className="sh-cat-support__media">
                <img
                  src={COURSE_ADVISOR_PHOTO}
                  alt="Admissions advisor assisting a prospective learner"
                  loading="lazy"
                  decoding="async"
                />
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 9 — CATALOGUE FAQS */}
        <section id="faq-section" className="sh-cat-faqs" aria-labelledby="faq-heading">
          <div className="sh-cat-faqs__inner">
            <div className="sh-cat-faqs__head">
              <span className="sh-cat-eyebrow">Catalogue FAQs</span>
              <h2 id="faq-heading" className="sh-cat-sec-h2" style={{ marginBottom: 0 }}>
                Common Questions About Exploring Programmes.
              </h2>
            </div>

            <div className="sh-cat-faq-list">
              {CATALOG_FAQS.map((item, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div key={item.q} className="sh-cat-faq-item">
                    <button
                      type="button"
                      className="sh-cat-faq-btn"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                    >
                      <span className="sh-cat-faq-q">{item.q}</span>
                      <ChevronDownIcon className={`sh-cat-faq-ic${isOpen ? ' is-open' : ''}`} />
                    </button>
                    {isOpen && <div className="sh-cat-faq-ans">{item.a}</div>}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 6 — FLOATING COMPARISON TRAY */}
        {compareCourses.length > 0 && (
          <div className="sh-cat-compare-tray" role="region" aria-label="Course comparison bar">
            <div className="sh-cat-compare-tray__left">
              <span className="sh-cat-compare-tray__count">
                {compareCourses.length} / 3 Selected
              </span>
              <div className="sh-cat-compare-tray__chips">
                {compareCourses.map((course) => (
                  <span key={course.id} className="sh-cat-compare-pill">
                    <span>{course.title}</span>
                    <button
                      type="button"
                      aria-label={`Remove ${course.title} from comparison`}
                      onClick={() => removeCompare(course.id)}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div className="sh-cat-compare-tray__actions">
              <button type="button" className="sh-cat-tray-clear" onClick={clearCompare}>
                Clear All
              </button>
              <button
                type="button"
                className="sh-cat-tray-now"
                onClick={() => setIsCompareOpen(true)}
              >
                Compare Now
              </button>
            </div>
          </div>
        )}

        {/* Mobile Filter Slide-Out Drawer */}
        {mobileFiltersOpen && (
          <div
            id="mobile-filter-drawer"
            className="sh-cat-drawer-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="Filter programmes"
            onClick={(e) => {
              if (e.target === e.currentTarget) setMobileFiltersOpen(false);
            }}
          >
            <div className="sh-cat-drawer">
              <div className="sh-cat-drawer__head">
                <h3>Filter Programmes</h3>
                <button
                  type="button"
                  className="sh-cat-modal__close"
                  aria-label="Close filters"
                  onClick={() => setMobileFiltersOpen(false)}
                >
                  <CloseIcon />
                </button>
              </div>

              {renderFilterFields('mobile')}

              <div className="sh-cat-drawer__foot">
                <button
                  type="button"
                  className="sh-cat-dir-action-pill"
                  onClick={() => {
                    resetAllFilters();
                    setMobileFiltersOpen(false);
                  }}
                >
                  Clear All
                </button>
                <button
                  type="button"
                  className="sh-cat-btn-primary"
                  onClick={() => setMobileFiltersOpen(false)}
                >
                  Apply
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Advisor Callback Modal */}
        {advisorOpen && (
          <div
            className="sh-cat-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="advisor-modal-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setAdvisorOpen(false);
            }}
          >
            <div className="sh-cat-modal sh-cat-modal--sm">
              <div className="sh-cat-modal__head" style={{ paddingBottom: 0, borderBottom: 0 }}>
                <h3 id="advisor-modal-title">Talk to an Admissions Advisor</h3>
                <button
                  type="button"
                  className="sh-cat-modal__close"
                  aria-label="Close advisor dialog"
                  onClick={() => setAdvisorOpen(false)}
                >
                  <CloseIcon />
                </button>
              </div>

              <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--sh-text-secondary)' }}>
                Leave your details below to request a callback from an admissions advisor, or visit
                our Contact page.
              </p>

              <form
                className="sh-cat-advisor-form"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (advisorSubmitting) return;
                  setAdvisorError('');
                  setAdvisorSubmitting(true);
                  try {
                    const res = await submitLead({
                      fullName: advisorName.trim(),
                      email: advisorEmail.trim(),
                      phone: advisorPhone.trim(),
                      countryCode,
                      programme: 'General Course Catalogue Enquiry',
                      source: 'courses_modal',
                    });
                    setAdvisorRef(res.referenceId || '');
                    setAdvisorSubmitted(true);
                    setAdvisorName('');
                    setAdvisorEmail('');
                    setAdvisorPhone('');
                  } catch (err) {
                    setAdvisorError(err?.message || 'Unable to submit callback request.');
                  } finally {
                    setAdvisorSubmitting(false);
                  }
                }}
              >
                <input
                  type="text"
                  required
                  placeholder="Full Name"
                  value={advisorName}
                  onChange={(e) => setAdvisorName(e.target.value)}
                />
                <input
                  type="email"
                  required
                  placeholder="Email Address"
                  value={advisorEmail}
                  onChange={(e) => setAdvisorEmail(e.target.value)}
                />
                <input
                  type="tel"
                  required
                  placeholder="Phone Number (e.g. +91 98765 43210)"
                  value={advisorPhone}
                  onChange={(e) => setAdvisorPhone(e.target.value)}
                />
                {advisorError && (
                  <p style={{ margin: 0, fontSize: '13px', color: '#dc2626' }} role="alert">
                    {advisorError}
                  </p>
                )}
                <button type="submit" className="sh-cat-btn-primary" disabled={advisorSubmitting}>
                  {advisorSubmitting ? 'Sending...' : 'Request Callback'}
                </button>
              </form>

              {advisorSubmitted && (
                <div className="sh-cat-advisor-confirm" role="status">
                  Callback request saved{advisorRef ? ` (Ref: ${advisorRef})` : ''}. You can also
                  continue to our{' '}
                  <Link to="/contact" style={{ color: 'inherit', textDecoration: 'underline' }}>
                    Contact page
                  </Link>
                  .
                </div>
              )}
            </div>
          </div>
        )}

        {/* Quick Syllabus Preview Modal */}
        {syllabusCourse && (
          <div
            className="sh-cat-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="syllabus-modal-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSyllabusCourse(null);
            }}
          >
            <div className="sh-cat-modal">
              <div className="sh-cat-modal__head">
                <div>
                  <span className="sh-cat-modal__uni">{syllabusCourse.university}</span>
                  <h3 id="syllabus-modal-title">{syllabusCourse.title}</h3>
                </div>
                <button
                  type="button"
                  className="sh-cat-modal__close"
                  aria-label="Close syllabus preview"
                  onClick={() => setSyllabusCourse(null)}
                >
                  <CloseIcon />
                </button>
              </div>

              <div className="sh-cat-modal__specs">
                <div>
                  <span>QUALIFICATION</span>
                  <strong>{syllabusCourse.degree}</strong>
                </div>
                <div>
                  <span>DURATION</span>
                  <strong>{syllabusCourse.months} months</strong>
                </div>
                <div>
                  <span>FORMAT</span>
                  <strong>{syllabusCourse.hybrid ? 'Online / Blended' : '100% Online'}</strong>
                </div>
                <div>
                  <span>TUITION</span>
                  <strong>
                    {formatCurrencyAmount(
                      coursesService.getCoursePriceForCountry(syllabusCourse, countryCode)
                        .totalFee,
                      countryCode
                    )}
                  </strong>
                </div>
              </div>

              <div>
                <h4 style={{ margin: '0 0 10px', fontSize: 15, fontWeight: 600 }}>
                  Core Curriculum Structure
                </h4>
                <ul className="sh-cat-modal__modules">
                  {syllabusModules.map((sem, idx) => (
                    <li key={sem.semester}>
                      <span>{String(idx + 1).padStart(2, '0')}</span>
                      <div>
                        <strong style={{ display: 'block', fontSize: 13.5 }}>
                          {sem.semester} · {sem.title}
                        </strong>
                        <span style={{ fontSize: 12.5, color: 'var(--sh-text-secondary)' }}>
                          {sem.modules[0]}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="sh-cat-modal__foot">
                <span style={{ fontSize: 12.5, color: 'var(--sh-muted)' }}>
                  {getFeeListNotice(currencyCode)}
                </span>
                <div className="sh-cat-modal__foot-actions">
                  <button
                    type="button"
                    className="sh-cat-dir-action-pill"
                    onClick={() => setSyllabusCourse(null)}
                  >
                    Close
                  </button>
                  <Link
                    to={`/courses/${syllabusCourse.slug}`}
                    className="sh-cat-btn-primary"
                    onClick={() => setSyllabusCourse(null)}
                  >
                    <span>View Full Details</span>
                    <ArrowRightIcon />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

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
      </main>

      <Footer variant="navy" />
    </div>
  );
}
