import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import NotFoundPage from './NotFoundPage';
import { usePlatform } from '../context/PlatformContext';
import { useCourseActions } from '../hooks/useCourseActions';
import { formatCurrencyAmount } from '../services/countryCurrencyService';
import { coursesService, usePublishedCourses } from '../services/domainServices';
import { fetchCourseBySlugFromApi } from '../api/backendApi';
import { getCourseLandingData } from '../data/courseDetailsContent';
import { buildCourseDetailsViewModel } from '../data/courseDetailsSectionData';
import {
  COURSE_ADVISOR_PHOTO,
  COURSE_DETAIL_PHOTO,
  getCourseFallbackImage,
  getCourseMedia,
} from '../data/courseMedia';
import styles from './CourseDetailEnhancements.module.css';

/* Lightweight inline icons */
function IconSvg({ name, className = '', style }) {
  const iconProps = {
    className: className || undefined,
    style,
    width: style?.width ?? 18,
    height: style?.height ?? 18,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.9',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  };

  switch (name) {
    case 'bank':
      return (
        <svg {...iconProps}>
          <path d="M3 10.5 12 5l9 5.5" />
          <path d="M5.5 10.5V19M9.8 10.5V19M14.2 10.5V19M18.5 10.5V19M3.5 20h17" />
        </svg>
      );
    case 'download':
      return (
        <svg {...iconProps}>
          <path d="M12 3v12" />
          <path d="m7 10 5 5 5-5" />
          <path d="M5 21h14" />
        </svg>
      );
    case 'bookmark':
      return (
        <svg {...iconProps}>
          <path d="M6 4h12v17l-6-4-6 4V4z" />
        </svg>
      );
    case 'bookmark-filled':
      return (
        <svg {...iconProps} fill="currentColor">
          <path d="M6 4h12v17l-6-4-6 4V4z" />
        </svg>
      );
    case 'check':
      return (
        <svg {...iconProps} strokeWidth="2">
          <circle cx="12" cy="12" r="9" />
          <path d="m8.8 12.2 2.2 2.2 4.2-4.4" />
        </svg>
      );
    case 'target':
      return (
        <svg {...iconProps}>
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="4.5" />
          <circle cx="12" cy="12" r="1.2" fill="currentColor" />
        </svg>
      );
    case 'arrow-right':
      return (
        <svg {...iconProps} strokeWidth="2">
          <path d="M5 12h14" />
          <path d="m13 6 6 6-6 6" />
        </svg>
      );
    case 'chevron-down':
      return (
        <svg {...iconProps} strokeWidth="2">
          <path d="m6 9 6 6 6-6" />
        </svg>
      );
    case 'chevron-right':
      return (
        <svg {...iconProps} strokeWidth="2">
          <path d="m9 6 6 6-6 6" />
        </svg>
      );
    case 'info':
      return (
        <svg {...iconProps}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 16v-4" />
          <path d="M12 8h.01" />
        </svg>
      );
    case 'about':
    case 'materials':
      return (
        <svg {...iconProps}>
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 3H20v17H6.5A2.5 2.5 0 0 1 4 17.5v-12A2.5 2.5 0 0 1 6.5 3z" />
        </svg>
      );
    case 'understand':
      return (
        <svg {...iconProps}>
          <path d="M12 3a6 6 0 0 0-4 10.5V17h8v-3.5A6 6 0 0 0 12 3z" />
          <path d="M9.5 21h5" />
        </svg>
      );
    case 'suitable':
    case 'discussions':
      return (
        <svg {...iconProps}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case 'experience':
    case 'live':
      return (
        <svg {...iconProps}>
          <rect x="2.5" y="4.5" width="19" height="12" rx="2" />
          <path d="M2 19.5h20" />
        </svg>
      );
    case 'recorded':
      return (
        <svg {...iconProps}>
          <circle cx="12" cy="12" r="9" />
          <path d="m10 8.5 6 3.5-6 3.5z" fill="currentColor" />
        </svg>
      );
    case 'assignments':
    case 'assessments':
      return (
        <svg {...iconProps}>
          <rect x="4" y="3.5" width="16" height="17" rx="2" />
          <path d="M8 8.5h8M8 12.5h8M8 16.5h5" />
        </svg>
      );
    case 'cases':
      return (
        <svg {...iconProps}>
          <rect x="3" y="7" width="18" height="13" rx="2" />
          <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
        </svg>
      );
    case 'support':
      return (
        <svg {...iconProps}>
          <path d="M4 13a8 8 0 0 1 16 0" />
          <rect x="2" y="13" width="4" height="6" rx="1.5" />
          <rect x="18" y="13" width="4" height="6" rx="1.5" />
        </svg>
      );
    default:
      return (
        <svg {...iconProps}>
          <circle cx="12" cy="12" r="8" />
        </svg>
      );
  }
}

const SECTION_NAV_ITEMS = [
  { id: 'overview-section', label: 'Overview' },
  { id: 'programme-fit', label: 'Programme Fit' },
  { id: 'what-you-will-learn', label: 'What You Learn' },
  { id: 'skills-map', label: 'Subjects & Skills' },
  { id: 'curriculum-section', label: 'Curriculum' },
  { id: 'learning-experience', label: 'Learning Experience' },
  { id: 'projects-section', label: 'Projects' },
  { id: 'career-pathways', label: 'Careers' },
  { id: 'institution-section', label: 'Institution' },
  { id: 'eligibility-section', label: 'Eligibility' },
  { id: 'fees-section', label: 'Fees' },
  { id: 'admission-process', label: 'Admission' },
  { id: 'faq-section', label: 'FAQs' },
  { id: 'related-programmes', label: 'Related' },
];

function handleTabKeyDown(e, currentIndex, count, onSelect, orientation = 'horizontal') {
  const prevKey = orientation === 'vertical' ? 'ArrowUp' : 'ArrowLeft';
  const nextKey = orientation === 'vertical' ? 'ArrowDown' : 'ArrowRight';
  let nextIdx = null;

  if (e.key === nextKey) {
    nextIdx = (currentIndex + 1) % count;
  } else if (e.key === prevKey) {
    nextIdx = (currentIndex - 1 + count) % count;
  } else if (e.key === 'Home') {
    nextIdx = 0;
  } else if (e.key === 'End') {
    nextIdx = count - 1;
  }

  if (nextIdx !== null) {
    e.preventDefault();
    onSelect(nextIdx);
    const tablist = e.currentTarget.closest('[role="tablist"]');
    const tabs = tablist?.querySelectorAll('[role="tab"]');
    tabs?.[nextIdx]?.focus();
  }
}

export default function CourseDetailPage() {
  const { courseId } = useParams();
  const { countryCode } = usePlatform();
  const { isWishlisted, toggleWishlist, isCompared, toggleCompare } = useCourseActions();

  const { courses: publishedCourses, loading: catalogLoading } = usePublishedCourses();
  const [directCourse, setDirectCourse] = useState(null);
  const [directLoading, setDirectLoading] = useState(false);
  const [directError, setDirectError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  const catalogMatch = useMemo(() => {
    const raw = String(courseId || '').trim().toLowerCase();
    return (
      publishedCourses.find(
        (c) =>
          String(c.slug || '').toLowerCase() === raw ||
          String(c.id) === raw ||
          (c.dbId !== undefined && String(c.dbId) === raw)
      ) ||
      coursesService.getCourseBySlugOrId(courseId) ||
      null
    );
  }, [publishedCourses, courseId]);

  useEffect(() => {
    if (catalogMatch || !courseId) {
      setDirectCourse(null);
      setDirectError('');
      return;
    }
    let active = true;
    setDirectLoading(true);
    setDirectError('');
    fetchCourseBySlugFromApi(courseId)
      .then((res) => {
        if (!active) return;
        if (res?.ok && res?.course) {
          setDirectCourse(res.course);
        } else if (res?.error) {
          setDirectError(res.error);
          setDirectCourse(null);
        } else {
          setDirectCourse(null);
        }
      })
      .catch((err) => {
        if (active) {
          setDirectError(err?.message || 'Unable to load programme details right now.');
          setDirectCourse(null);
        }
      })
      .finally(() => {
        if (active) setDirectLoading(false);
      });
    return () => {
      active = false;
    };
  }, [catalogMatch, courseId, retryCount]);

  const program = useMemo(() => {
    const match = catalogMatch || directCourse;
    if (!match) return null;
    return {
      ...match,
      fee: Number(match.feeInr ?? match.fee ?? 0),
      months: Number(match.months ?? 12),
    };
  }, [catalogMatch, directCourse]);

  const content = useMemo(() => getCourseLandingData(program), [program]);
  const viewModel = useMemo(
    () => (program && content ? buildCourseDetailsViewModel(program, content) : null),
    [program, content]
  );

  const [fitKey, setFitKey] = useState('graduates');
  const [skillMapIdx, setSkillMapIdx] = useState(0);
  const [openSemesters, setOpenSemesters] = useState(() => ({ 'sem-1': true }));
  const [openSubjects, setOpenSubjects] = useState(() => ({ 'sem-1-sub-1': true }));
  const [weekDayKey, setWeekDayKey] = useState('mon');
  const [careerIdx, setCareerIdx] = useState(0);
  const [eligChecks, setEligChecks] = useState([false, false, false]);
  const [feeRegion, setFeeRegion] = useState(() => (countryCode === 'US' ? 'usd' : 'inr'));
  const [openFaqIdx, setOpenFaqIdx] = useState(0);
  const [toastMsg, setToastMsg] = useState('');
  const [activeSection, setActiveSection] = useState('overview-section');
  const toastTimerRef = useRef(null);
  const mainRef = useRef(null);
  const navBarRef = useRef(null);

  useEffect(() => {
    if (countryCode === 'US') setFeeRegion('usd');
    else if (countryCode === 'IN') setFeeRegion('inr');
  }, [countryCode]);

  useEffect(() => {
    setFitKey('graduates');
    setSkillMapIdx(0);
    setOpenSemesters({ 'sem-1': true });
    setOpenSubjects({ 'sem-1-sub-1': true });
    setWeekDayKey('mon');
    setCareerIdx(0);
    setEligChecks([false, false, false]);
    setOpenFaqIdx(0);
    setActiveSection('overview-section');
  }, [courseId]);

  useEffect(
    () => () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    },
    []
  );

  useEffect(() => {
    const root = mainRef.current;
    if (!root) return undefined;

    const revealEls = Array.from(root.querySelectorAll('[data-reveal]'));
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const markVisible = (el) => {
      el.classList.remove(styles.revealPending);
      el.classList.add(styles.isVisible);
    };

    let revealObserver = null;
    if (
      typeof window === 'undefined' ||
      !('IntersectionObserver' in window) ||
      reducedMotion
    ) {
      revealEls.forEach(markVisible);
    } else {
      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              markVisible(entry.target);
              revealObserver?.unobserve(entry.target);
            }
          });
        },
        { threshold: 0, rootMargin: '0px 0px 120px 0px' }
      );
      revealEls.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top <= window.innerHeight + 120) {
          markVisible(el);
        } else {
          el.classList.add(styles.revealPending);
          revealObserver.observe(el);
        }
      });
    }

    const sectionIds = SECTION_NAV_ITEMS.map((item) => item.id);
    const navObserver =
      typeof window !== 'undefined' && 'IntersectionObserver' in window
        ? new IntersectionObserver(
            (entries) => {
              const visible = entries
                .filter((e) => e.isIntersecting)
                .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
              if (visible[0]?.target?.id) {
                setActiveSection(visible[0].target.id);
              }
            },
            { rootMargin: '-72px 0px -55% 0px', threshold: 0.02 }
          )
        : null;

    if (navObserver) {
      sectionIds.forEach((id) => {
        const el = document.getElementById(id);
        if (el) navObserver.observe(el);
      });
    }

    return () => {
      revealObserver?.disconnect();
      navObserver?.disconnect();
    };
  }, [courseId, program?.slug]);

  useEffect(() => {
    const nav = navBarRef.current;
    if (!nav) return;
    const activeLink = nav.querySelector(`[data-nav-id="${activeSection}"]`);
    if (!activeLink) return;
    const linkLeft = activeLink.offsetLeft;
    const linkRight = linkLeft + activeLink.offsetWidth;
    const viewLeft = nav.scrollLeft;
    const viewRight = viewLeft + nav.clientWidth;
    if (linkLeft < viewLeft) {
      nav.scrollLeft = Math.max(0, linkLeft - 12);
    } else if (linkRight > viewRight) {
      nav.scrollLeft = linkRight - nav.clientWidth + 12;
    }
  }, [activeSection]);

  const scrollToSection = useCallback((sectionId) => {
    const target = document.getElementById(sectionId);
    if (!target) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    setActiveSection(sectionId);
  }, []);

  const brochureUrl = program?.brochureUrl || content?.brochureUrl || '';

  const relatedProgrammes = useMemo(() => {
    if (!program) return [];
    const RELATED_FIELDS = {
      'Law & Professional Studies': ['Business & Management', 'Finance & Accounting', 'Management', 'Finance'],
      'Healthcare & Life Sciences': ['Education & Teaching', 'AI & Data Science', 'Analytics & AI'],
      'Education & Teaching': ['Design & Creative Studies', 'Technology & Computer Science', 'Healthcare & Life Sciences'],
      'Engineering & Technology': ['Technology & Computer Science', 'AI & Data Science', 'Technology', 'Analytics & AI'],
      'Design & Creative Studies': ['Marketing & Communication', 'Technology & Computer Science', 'Education & Teaching'],
      'Technology & Computer Science': ['AI & Data Science', 'Engineering & Technology', 'Technology', 'Analytics & AI'],
      'AI & Data Science': ['Technology & Computer Science', 'Engineering & Technology', 'Finance & Accounting', 'Analytics & AI'],
      'Finance & Accounting': ['Business & Management', 'AI & Data Science', 'Law & Professional Studies', 'Finance', 'Management'],
      'Marketing & Communication': ['Business & Management', 'Design & Creative Studies', 'Marketing', 'Management'],
      'Business & Management': ['Finance & Accounting', 'Marketing & Communication', 'Law & Professional Studies', 'Management'],
    };
    const others = publishedCourses.filter((c) => c.slug !== program.slug);
    const sameField = others.filter((c) => c.field === program.field);
    const closeFields = new Set(RELATED_FIELDS[program.field] || []);
    const relatedField = others.filter(
      (c) => c.field !== program.field && closeFields.has(c.field)
    );
    const sameDegree = others.filter(
      (c) =>
        c.field !== program.field &&
        !closeFields.has(c.field) &&
        (c.degree === program.degree || c.level === program.level)
    );
    return [...sameField, ...relatedField, ...sameDegree].slice(0, 3);
  }, [publishedCourses, program]);

  /* Loading state */
  if (!program && (catalogLoading || directLoading)) {
    return (
      <div className={styles.pageShell}>
        <Header alwaysSolid />
        <main className={styles.stateMain} aria-busy="true" aria-live="polite">
          <div className={styles.container}>
            <div className={styles.stateCard}>
              <span className={styles.stateSpinner} aria-hidden="true" />
              <h1 className={styles.stateTitle}>Loading programme details</h1>
              <p className={styles.stateText}>
                Fetching curriculum, fees, and admissions information for this course.
              </p>
            </div>
          </div>
        </main>
        <Footer variant="navy" />
      </div>
    );
  }

  /* Error state */
  if (!program && directError) {
    return (
      <div className={styles.pageShell}>
        <Header alwaysSolid />
        <main className={styles.stateMain}>
          <div className={styles.container}>
            <div className={styles.stateCard} role="alert">
              <h1 className={styles.stateTitle}>Unable to load programme</h1>
              <p className={styles.stateText}>{directError}</p>
              <div className={styles.stateActions}>
                <button
                  type="button"
                  className={`${styles.btn} ${styles.btnPrimary}`}
                  onClick={() => setRetryCount((c) => c + 1)}
                >
                  Try Again
                </button>
                <Link to="/courses" className={`${styles.btn} ${styles.btnOutline}`}>
                  Browse All Courses
                </Link>
              </div>
            </div>
          </div>
        </main>
        <Footer variant="navy" />
      </div>
    );
  }

  /* Empty / Not found state */
  if (!program || !content || !viewModel) {
    return <NotFoundPage />;
  }

  const applyPath = `/apply?course=${encodeURIComponent(program.slug)}`;
  const enquirePath = `/contact?course=${encodeURIComponent(program.slug)}`;
  const media = getCourseMedia(program);
  const wishlisted = isWishlisted(program.slug);
  const compared = isCompared(program.id);

  const showToast = (msg) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(''), 3400);
  };

  const handleSaveToggle = async () => {
    const nowSaved = await toggleWishlist(program.slug);
    if (nowSaved === null) return;
    showToast(
      nowSaved
        ? `${program.title} saved to your shortlist.`
        : `${program.title} removed from saved programmes.`
    );
  };

  const handleCompareToggle = () => {
    const ok = toggleCompare(program.id);
    if (ok) {
      showToast(
        compared
          ? `${program.title} removed from comparison.`
          : `${program.title} added to comparison.`
      );
    }
  };

  const toggleSemester = (semId) => {
    setOpenSemesters((prev) => ({ ...prev, [semId]: !prev[semId] }));
  };

  const toggleSubject = (subId) => {
    setOpenSubjects((prev) => ({ ...prev, [subId]: !prev[subId] }));
  };

  const activeFit =
    viewModel.fitProfiles.find((f) => f.key === fitKey) || viewModel.fitProfiles[0];
  const activeSkillMap =
    viewModel.skillsOutcomeMap[skillMapIdx] || viewModel.skillsOutcomeMap[0];
  const activeWeekDay =
    viewModel.sampleWeekDays.find((d) => d.key === weekDayKey) || viewModel.sampleWeekDays[0];
  const activeCareer =
    viewModel.careerPathways[careerIdx] || viewModel.careerPathways[0];

  const checkedCount = eligChecks.filter(Boolean).length;
  const eligTotal = viewModel.eligibilityChecklist?.length || 3;
  const eligStatus =
    checkedCount === 0
      ? {
          cls: '',
          text: 'Tick the items above to review your readiness before applying.',
        }
      : checkedCount < eligTotal
        ? {
            cls: styles.eligStatusPartial,
            text: `${checkedCount} of ${eligTotal} items checked. Review remaining requirements or proceed to the admission page for guidance.`,
          }
        : {
            cls: styles.eligStatusReady,
            text: 'All informational readiness items checked. You can proceed to submit your formal application for review.',
          };

  const usdPricing = coursesService.getCoursePriceForCountry(program, 'US');
  const hasUsdPricing = Number(usdPricing?.totalFee) > 0;
  const activeCountryForFee = feeRegion === 'usd' && hasUsdPricing ? 'US' : 'IN';
  const feePricing = coursesService.getCoursePriceForCountry(program, activeCountryForFee);

  const projectCards = [
    ...(viewModel.sampleProjects || []),
    ...(viewModel.capstoneProject ? [viewModel.capstoneProject] : []),
  ];

  return (
    <div className={styles.pageShell}>
      <Header alwaysSolid />

      <main ref={mainRef} id="main-content" className={styles.pageRoot}>
        {/* Toast notification */}
        {toastMsg && (
          <div className={styles.toast} role="status" aria-live="polite">
            <IconSvg name="check" className={styles.toastIcon} />
            <span>{toastMsg}</span>
          </div>
        )}

        {/* HERO */}
        <section className={styles.hero} aria-labelledby="course-hero-title">
          <div className={styles.container}>
            <div className={styles.heroGrid}>
              <div className={styles.heroLeft}>
                <div className={styles.heroBadges}>
                  <span className={styles.heroBadge}>{viewModel.qualificationLabel}</span>
                  <span className={`${styles.heroBadge} ${styles.heroBadgeInst}`}>
                    <IconSvg name="bank" />
                    <span>{program.university || '[Partner Institution Name — Editable]'}</span>
                  </span>
                </div>

                <h1 id="course-hero-title" className={styles.heroTitle}>
                  {program.title}
                </h1>

                <p className={styles.heroLead}>{content.heroLead || program.tagline}</p>

                <div className={styles.heroActions}>
                  <Link to={applyPath} className={`${styles.btn} ${styles.btnPrimary}`}>
                    <span>Apply Now</span>
                    <IconSvg name="arrow-right" />
                  </Link>

                  <Link to={enquirePath} className={`${styles.btn} ${styles.btnHeroGhost}`}>
                    <span>Enquire About Programme</span>
                  </Link>

                  <button
                    type="button"
                    aria-pressed={wishlisted}
                    className={`${styles.btn} ${styles.btnHeroGhost} ${wishlisted ? styles.btnHeroActive : ''}`}
                    onClick={handleSaveToggle}
                  >
                    <IconSvg name={wishlisted ? 'bookmark-filled' : 'bookmark'} />
                    <span>{wishlisted ? 'Saved' : 'Save Programme'}</span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={compared}
                    className={`${styles.btn} ${styles.btnHeroGhost} ${compared ? styles.btnHeroActive : ''}`}
                    onClick={handleCompareToggle}
                  >
                    <span>{compared ? 'Comparing' : 'Compare Programme'}</span>
                  </button>

                  {brochureUrl && (
                    <a
                      href={brochureUrl}
                      download
                      className={`${styles.btn} ${styles.btnHeroGhost}`}
                    >
                      <IconSvg name="download" />
                      <span>Download Brochure</span>
                    </a>
                  )}
                </div>
              </div>

              <div className={styles.heroVisual}>
                <img
                  src={media.image}
                  alt={`${program.title} cohort collaboration`}
                  decoding="async"
                  onError={(e) => {
                    if (e.currentTarget.dataset.fallbackApplied === '1') return;
                    e.currentTarget.dataset.fallbackApplied = '1';
                    e.currentTarget.src = getCourseFallbackImage(program);
                  }}
                />
              </div>
            </div>
          </div>
        </section>

        {/* OVERLAPPING FACTS BAR */}
        <div className={styles.factsWrap}>
          <div className={styles.container}>
            <dl className={styles.factsBar}>
              <div className={styles.factItem}>
                <dt>Subject</dt>
                <dd>{program.field}</dd>
              </div>
              <div className={styles.factItem}>
                <dt>Duration</dt>
                <dd>{program.months} Months</dd>
              </div>
              <div className={styles.factItem}>
                <dt>Mode</dt>
                <dd>{viewModel.modeLabel}</dd>
              </div>
              <div className={styles.factItem}>
                <dt>Qualification</dt>
                <dd>{viewModel.qualificationLabel}</dd>
              </div>
              <div className={styles.factItem}>
                <dt>Status</dt>
                <dd className={styles.factStatus}>
                  {program.isSampleRecord ? 'Sample / Demo Record' : 'Published'}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        {/* STICKY SECTION NAVIGATION */}
        <nav className={styles.subnav} aria-label="Programme sections">
          <div className={styles.container}>
            <div ref={navBarRef} className={styles.subnavList}>
              {SECTION_NAV_ITEMS.filter((item) => {
                if (item.id === 'skills-map' && !activeSkillMap) return false;
                if (item.id === 'career-pathways' && !activeCareer) return false;
                if (item.id === 'related-programmes' && relatedProgrammes.length === 0) return false;
                return true;
              }).map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    data-nav-id={item.id}
                    className={`${styles.subnavLink} ${isActive ? styles.subnavLinkActive : ''}`}
                    aria-current={isActive ? 'true' : undefined}
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToSection(item.id);
                    }}
                  >
                    {item.label}
                  </a>
                );
              })}
            </div>
          </div>
        </nav>

        {/* TWO-COLUMN MAIN WORKSPACE + STICKY FEE CARD */}
        <div className={styles.workspaceWrap}>
          <div className={styles.container}>
            <div className={styles.workspaceGrid}>
              {/* LEFT CONTENT COLUMN (15 SECTIONS IN ORDER) */}
              <div className={styles.sectionsStack}>
                {/* 1. OVERVIEW */}
                <section
                  id="overview-section"
                  data-reveal
                  className={`${styles.panel} ${styles.panelLavender} ${styles.revealSection}`}
                  aria-labelledby="overview-h"
                >
                  <div className={styles.panelHead}>
                    <span className={styles.pillLavender}>Programme Overview</span>
                    <h2 id="overview-h" className={styles.sectionHeading}>
                      {content.discover?.title ||
                        'Structured University Education Built for Real Contexts.'}
                    </h2>
                    <span className={styles.headingRule} aria-hidden="true" />
                    <p className={styles.sectionLead}>
                      {content.discover?.purpose ||
                        `The ${program.title} builds core foundations alongside applied decision-making frameworks, helping learners connect theory to real organisational practice.`}
                    </p>
                  </div>

                  <div className={styles.overviewMedia}>
                    <img
                      src={COURSE_DETAIL_PHOTO}
                      alt="Learners participating in structured online and blended study"
                      decoding="async"
                      onError={(e) => {
                        if (e.currentTarget.dataset.fallbackApplied === '1') return;
                        e.currentTarget.dataset.fallbackApplied = '1';
                        e.currentTarget.src = getCourseFallbackImage(program);
                      }}
                    />
                  </div>

                  <div className={styles.grid2}>
                    {viewModel.overviewCards.map((card) => (
                      <article key={card.key} className={styles.card}>
                        <span className={`${styles.iconBadge} ${styles[`tone_${card.tone}`] || ''}`}>
                          <IconSvg name={card.key} />
                        </span>
                        <h3 className={styles.cardTitle}>{card.title}</h3>
                        <p className={styles.cardText}>{card.desc}</p>
                      </article>
                    ))}
                  </div>
                </section>

                {/* 2. PROGRAMME FIT */}
                <section
                  id="programme-fit"
                  data-reveal
                  className={`${styles.panel} ${styles.panelPeach} ${styles.revealSection}`}
                  aria-labelledby="fit-explorer-h"
                >
                  <div className={styles.panelHead}>
                    <span className={styles.pillLavender}>Programme Fit Explorer</span>
                    <h2 id="fit-explorer-h" className={styles.sectionHeading}>
                      Is This Programme Right for You?
                    </h2>
                    <span className={styles.headingRule} aria-hidden="true" />
                    <p className={styles.sectionLead}>
                      Informative guide only — select your current stage to explore learning goals.
                      Not an eligibility or admission decision.
                    </p>
                  </div>

                  <div className={styles.underlineTabs} role="tablist" aria-label="Learner profile selector">
                    {viewModel.fitProfiles.map((profile, idx) => {
                      const isSelected = activeFit.key === profile.key;
                      return (
                        <button
                          key={profile.key}
                          type="button"
                          role="tab"
                          aria-selected={isSelected}
                          tabIndex={isSelected ? 0 : -1}
                          className={`${styles.underlineTab} ${isSelected ? styles.underlineTabActive : ''}`}
                          onClick={() => setFitKey(profile.key)}
                          onKeyDown={(e) =>
                            handleTabKeyDown(e, idx, viewModel.fitProfiles.length, (nextIdx) =>
                              setFitKey(viewModel.fitProfiles[nextIdx].key)
                            )
                          }
                        >
                          {profile.label}
                        </button>
                      );
                    })}
                  </div>

                  <div key={activeFit.key} className={`${styles.card} ${styles.tabPanelFade}`} role="tabpanel">
                    <div className={styles.fitSummary}>
                      <span className={styles.pillLavender}>{activeFit.badge}</span>
                      <h3 className={styles.cardTitle}>{activeFit.heading}</h3>
                      <p className={styles.cardText}>{activeFit.summary}</p>
                    </div>

                    <div className={styles.grid2}>
                      <div className={styles.subCard}>
                        <h4 className={styles.subCardTitle}>Key Programme Benefits</h4>
                        <ul className={styles.bulletList}>
                          {activeFit.benefits.map((item, bIdx) => (
                            <li key={`fit-benefit-${bIdx}`}>
                              <IconSvg name="check" className={styles.bulletIconSuccess} />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className={styles.subCard}>
                        <h4 className={styles.subCardTitle}>Target Learning Goals</h4>
                        <ul className={styles.bulletList}>
                          {activeFit.goals.map((item, gIdx) => (
                            <li key={`fit-goal-${gIdx}`}>
                              <IconSvg name="target" className={styles.bulletIconPrimary} />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </section>

                {/* 3. WHAT YOU WILL LEARN */}
                <section
                  id="what-you-will-learn"
                  data-reveal
                  className={`${styles.panel} ${styles.panelLavender} ${styles.revealSection}`}
                  aria-labelledby="what-learn-h"
                >
                  <div className={styles.panelHead}>
                    <span className={styles.pillLavender}>Core Capabilities</span>
                    <h2 id="what-learn-h" className={styles.sectionHeading}>
                      What You Will Learn.
                    </h2>
                    <span className={styles.headingRule} aria-hidden="true" />
                    <p className={styles.sectionLead}>
                      Core capability areas and curriculum outcomes structured across practical domains.
                    </p>
                  </div>

                  <div className={styles.grid2}>
                    {viewModel.capabilityDomains.map((dom) => (
                      <article key={dom.key} className={styles.card}>
                        <div className={styles.capHead}>
                          <span className={`${styles.pill} ${styles[`pill_${dom.tone}`] || styles.pillLavender}`}>
                            {dom.badge}
                          </span>
                          <IconSvg
                            name={dom.tone === 'coral' ? 'understand' : dom.tone === 'success' ? 'cases' : 'about'}
                            className={styles.capIcon}
                          />
                        </div>
                        <div className={styles.capItemsList}>
                          {dom.items.map((item, dIdx) => (
                            <div
                              key={`${dom.key}-${dIdx}`}
                              className={`${styles.capItem} ${dIdx > 0 ? styles.capItemSeparated : ''}`}
                            >
                              <h3 className={styles.cardTitle}>{item.title}</h3>
                              <p className={styles.cardText}>{item.desc}</p>
                            </div>
                          ))}
                        </div>
                      </article>
                    ))}
                  </div>
                </section>

                {/* 4. SUBJECTS TO SKILLS */}
                {activeSkillMap && (
                  <section
                    id="skills-map"
                    data-reveal
                    className={`${styles.panel} ${styles.panelDotted} ${styles.revealSection}`}
                    aria-labelledby="skills-map-h"
                  >
                    <div className={styles.panelHead}>
                      <span className={styles.pillLavender}>Interactive Skills Outcome Map</span>
                      <h2 id="skills-map-h" className={styles.sectionHeading}>
                        How Programme Subjects Connect to Practical Skills.
                      </h2>
                      <span className={styles.headingRule} aria-hidden="true" />
                      <p className={styles.sectionLead}>
                        Select any core subject below to inspect its mapped capability outcome and
                        applied focus.
                      </p>
                    </div>

                    <div className={styles.verticalSplit}>
                      <div className={styles.verticalTabs} role="tablist" aria-label="Core subjects">
                        {viewModel.skillsOutcomeMap.map((node, idx) => {
                          const isSelected = skillMapIdx === idx;
                          return (
                            <button
                              key={node.key}
                              type="button"
                              role="tab"
                              aria-selected={isSelected}
                              tabIndex={isSelected ? 0 : -1}
                              className={`${styles.verticalTabBtn} ${isSelected ? styles.verticalTabBtnActive : ''}`}
                              onClick={() => setSkillMapIdx(idx)}
                              onKeyDown={(e) =>
                                handleTabKeyDown(
                                  e,
                                  idx,
                                  viewModel.skillsOutcomeMap.length,
                                  setSkillMapIdx,
                                  'vertical'
                                )
                              }
                            >
                              <div>
                                <span className={styles.verticalTabKicker}>{node.semLabel} Subject</span>
                                <span className={styles.verticalTabTitle}>{node.subject}</span>
                              </div>
                              <IconSvg name="arrow-right" className={styles.verticalTabArrow} />
                            </button>
                          );
                        })}
                      </div>

                      <div
                        key={activeSkillMap.key}
                        className={`${styles.card} ${styles.detailPanel} ${styles.tabPanelFade}`}
                        role="tabpanel"
                      >
                        <div className={styles.flowPills}>
                          <span className={styles.pillLavender}>{activeSkillMap.subject}</span>
                          <IconSvg name="arrow-right" className={styles.flowArrow} />
                          <span className={styles.pillSuccess}>{activeSkillMap.outcomePill}</span>
                        </div>
                        <h3 className={styles.detailTitle}>{activeSkillMap.title}</h3>
                        <p className={styles.cardText}>{activeSkillMap.desc}</p>

                        <div className={styles.grid2}>
                          <div className={styles.subCard}>
                            <span className={styles.metaKicker}>Applied Practice</span>
                            <p className={styles.cardText}>{activeSkillMap.practice}</p>
                          </div>
                          <div className={styles.subCard}>
                            <span className={styles.metaKicker}>Related Project</span>
                            <p className={styles.cardText}>{activeSkillMap.project}</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className={styles.skillCardsGrid}>
                      {viewModel.skillCategories.map((cat) => (
                        <div key={cat.category} className={`${styles.card} ${styles.skillCard}`}>
                          <h3 className={styles.cardTitle}>{cat.category}</h3>
                          <ul className={styles.simpleList}>
                            {cat.items.map((item, itemIdx) => (
                              <li key={`${cat.category}-${itemIdx}`}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* 5. CURRICULUM */}
                <section
                  id="curriculum-section"
                  data-reveal
                  className={`${styles.panel} ${styles.panelDotted} ${styles.revealSection}`}
                  aria-labelledby="curriculum-h"
                >
                  <div className={styles.panelHeadRow}>
                    <div className={styles.panelHead}>
                      <span className={styles.pillLavender}>Sample/Demo Academic Structure</span>
                      <h2 id="curriculum-h" className={styles.sectionHeading}>
                        Curriculum &amp; Semester Journey.
                      </h2>
                      <span className={styles.headingRule} aria-hidden="true" />
                      <p className={styles.sectionLead}>
                        Expand any term or module to inspect sample subject descriptions, topics, and
                        learning outcomes. Exact syllabus details await institution confirmation.
                      </p>
                    </div>

                    {brochureUrl && (
                      <a
                        href={brochureUrl}
                        download
                        className={`${styles.btn} ${styles.btnOutline}`}
                      >
                        <IconSvg name="assignments" />
                        <span>Download Detailed Syllabus</span>
                      </a>
                    )}
                  </div>

                  <div className={styles.accordionStack}>
                    {viewModel.semesters.map((sem) => {
                      const isSemOpen = !!openSemesters[sem.id];
                      return (
                        <div key={sem.id} className={styles.accordionCard}>
                          <button
                            type="button"
                            className={styles.accordionTrigger}
                            aria-expanded={isSemOpen}
                            aria-controls={sem.id}
                            onClick={() => toggleSemester(sem.id)}
                          >
                            <span className={styles.accordionLeft}>
                              <span className={styles.pillLavender}>{sem.label}</span>
                              <span className={styles.accordionTitle}>{sem.title}</span>
                            </span>
                            <IconSvg
                              name="chevron-down"
                              className={`${styles.chevron} ${isSemOpen ? styles.chevronOpen : ''}`}
                            />
                          </button>

                          {isSemOpen && (
                            <div id={sem.id} className={`${styles.accordionBody} ${styles.accordionFade}`}>
                              {sem.subjects.map((sub) => {
                                const isSubOpen = !!openSubjects[sub.id];
                                return (
                                  <div key={sub.id} className={styles.nestedAccordion}>
                                    <button
                                      type="button"
                                      className={styles.nestedTrigger}
                                      aria-expanded={isSubOpen}
                                      aria-controls={sub.id}
                                      onClick={() => toggleSubject(sub.id)}
                                    >
                                      <span className={styles.nestedTitle}>
                                        {sub.code ? `${sub.code} · ` : ''}
                                        {sub.title}
                                      </span>
                                      <span className={styles.nestedMeta}>
                                        <span>Details</span>
                                        <IconSvg
                                          name="chevron-down"
                                          className={`${styles.chevron} ${isSubOpen ? styles.chevronOpen : ''}`}
                                        />
                                      </span>
                                    </button>

                                    {isSubOpen && (
                                      <div id={sub.id} className={`${styles.nestedBody} ${styles.accordionFade}`}>
                                        <p>{sub.desc}</p>
                                        <p>
                                          <strong>Learning Outcomes:</strong> {sub.outcomes}
                                        </p>
                                        <p>
                                          <strong>Related Skills:</strong> {sub.skills}
                                        </p>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* 6. LEARNING EXPERIENCE & SAMPLE WEEK */}
                <section
                  id="learning-experience"
                  data-reveal
                  className={`${styles.panel} ${styles.panelLavender} ${styles.revealSection}`}
                  aria-labelledby="learn-exp-h"
                >
                  <div className={styles.panelHead}>
                    <span className={styles.pillLavender}>How You Study</span>
                    <h2 id="learn-exp-h" className={styles.sectionHeading}>
                      A Structured Learning Experience.
                    </h2>
                    <span className={styles.headingRule} aria-hidden="true" />
                    <p className={styles.sectionLead}>
                      Designed for steady weekly progress with structured online modules, recorded
                      study resources, and responsive academic support.
                    </p>
                  </div>

                  <div className={styles.grid4}>
                    {viewModel.learningComponents.map((comp) => (
                      <div key={comp.key} className={styles.card}>
                        <span className={`${styles.iconBadge} ${styles[`tone_${comp.tone}`] || ''}`}>
                          <IconSvg name={comp.key} />
                        </span>
                        <h3 className={styles.cardTitle}>{comp.title}</h3>
                        <p className={styles.cardText}>{comp.desc}</p>
                      </div>
                    ))}
                  </div>

                  <div className={styles.weekWrapper}>
                    <div className={styles.weekHeader}>
                      <div>
                        <h3 className={styles.cardTitle}>Sample Learning Week (Illustrative Example)</h3>
                        <p className={styles.cardText}>
                          Click any day to preview how weekly study activities can be balanced
                          alongside work.
                        </p>
                      </div>
                      <span className={styles.pillLavender}>Example Schedule</span>
                    </div>

                    <div className={styles.underlineTabs} role="tablist" aria-label="Sample learning week">
                      {viewModel.sampleWeekDays.map((day, idx) => {
                        const active = day.key === activeWeekDay.key;
                        return (
                          <button
                            key={day.key}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            tabIndex={active ? 0 : -1}
                            className={`${styles.underlineTab} ${active ? styles.underlineTabActive : ''}`}
                            onClick={() => setWeekDayKey(day.key)}
                            onKeyDown={(e) =>
                              handleTabKeyDown(
                                e,
                                idx,
                                viewModel.sampleWeekDays.length,
                                (nextIdx) => setWeekDayKey(viewModel.sampleWeekDays[nextIdx].key)
                              )
                            }
                          >
                            {day.day}
                          </button>
                        );
                      })}
                    </div>

                    <div
                      key={activeWeekDay.key}
                      className={`${styles.card} ${styles.weekDetailCard} ${styles.tabPanelFade}`}
                      role="tabpanel"
                    >
                      <div>
                        <span className={styles.metaKicker}>{activeWeekDay.day} (Example)</span>
                        <h4 className={styles.cardTitle}>{activeWeekDay.title}</h4>
                        <p className={styles.cardText}>{activeWeekDay.detail}</p>
                      </div>
                      <span className={styles.pillLavender}>~1.5–2 hrs/day (Sample)</span>
                    </div>
                  </div>
                </section>

                {/* 7. PROJECTS */}
                <section
                  id="projects-section"
                  data-reveal
                  className={`${styles.panel} ${styles.panelProjects} ${styles.revealSection}`}
                  aria-labelledby="projects-h"
                >
                  <div className={styles.panelHead}>
                    <span className={styles.pillDark}>Sample Applied Projects</span>
                    <h2 id="projects-h" className={`${styles.sectionHeading} ${styles.sectionHeadingLight}`}>
                      Projects &amp; Practical Learning.
                    </h2>
                    <span className={styles.headingRule} aria-hidden="true" />
                    <p className={`${styles.sectionLead} ${styles.sectionLeadLight}`}>
                      All projects shown below are illustrative sample assignments representing how
                      concepts are applied.
                    </p>
                  </div>

                  <div className={styles.projectsGrid}>
                    {projectCards.map((proj) => (
                      <article key={proj.key || proj.title} className={styles.card}>
                        <span className={`${styles.pill} ${styles[`pill_${proj.tone}`] || styles.pillLavender}`}>
                          {proj.badge}
                        </span>
                        <h3 className={styles.cardTitle}>{proj.title}</h3>
                        <p className={styles.cardText}>
                          <strong>Focus Area:</strong> {proj.problem}
                        </p>
                        <div className={styles.projMeta}>
                          <span>
                            <strong>Skills:</strong> {proj.skills}
                          </span>
                          <span>
                            <strong>Deliverable:</strong> {proj.deliverable}
                          </span>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>

                {/* 8. CAREERS */}
                {activeCareer && (
                  <section
                    id="career-pathways"
                    data-reveal
                    className={`${styles.panel} ${styles.panelPeach} ${styles.revealSection}`}
                    aria-labelledby="career-path-h"
                  >
                    <div className={styles.panelHead}>
                      <span className={styles.pillLavender}>Career Pathway Explorer</span>
                      <h2 id="career-path-h" className={styles.sectionHeading}>
                        Possible Career Directions.
                      </h2>
                      <span className={styles.headingRule} aria-hidden="true" />
                      <p className={styles.sectionLead}>
                        Explore how programme learning areas align with common industry roles.
                        Outcomes depend on individual background; no jobs or salaries are guaranteed.
                      </p>
                    </div>

                    <div className={styles.verticalSplit}>
                      <div className={styles.verticalTabs} role="tablist" aria-label="Career role selector">
                        {viewModel.careerPathways.map((role, idx) => {
                          const active = careerIdx === idx;
                          return (
                            <button
                              key={role.key}
                              type="button"
                              role="tab"
                              aria-selected={active}
                              tabIndex={active ? 0 : -1}
                              className={`${styles.verticalTabBtn} ${active ? styles.verticalTabBtnActive : ''}`}
                              onClick={() => setCareerIdx(idx)}
                              onKeyDown={(e) =>
                                handleTabKeyDown(
                                  e,
                                  idx,
                                  viewModel.careerPathways.length,
                                  setCareerIdx,
                                  'vertical'
                                )
                              }
                            >
                              <span className={styles.verticalTabTitle}>{role.title}</span>
                              <IconSvg name="chevron-right" className={styles.verticalTabArrow} />
                            </button>
                          );
                        })}
                      </div>

                      <div
                        key={activeCareer.key}
                        className={`${styles.card} ${styles.detailPanel} ${styles.tabPanelFade}`}
                        role="tabpanel"
                      >
                        <div>
                          <span className={styles.pillLavender}>Illustrative Role Alignment</span>
                          <h3 className={styles.detailTitle}>{activeCareer.title}</h3>
                          <p className={styles.cardText}>{activeCareer.desc}</p>
                        </div>

                        <div className={styles.grid2}>
                          <div className={styles.subCard}>
                            <h4 className={styles.subCardTitle}>Relevant Skills</h4>
                            <ul className={styles.simpleList}>
                              {activeCareer.skills.map((s, sIdx) => (
                                <li key={`career-skill-${sIdx}`}>{s}</li>
                              ))}
                            </ul>
                          </div>

                          <div className={styles.subCard}>
                            <h4 className={styles.subCardTitle}>Programme Learning Areas</h4>
                            <ul className={styles.simpleList}>
                              {activeCareer.areas.map((a, aIdx) => (
                                <li key={`career-area-${aIdx}`}>{a}</li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>
                    </div>
                  </section>
                )}

                {/* 9. INSTITUTION */}
                <section
                  id="institution-section"
                  data-reveal
                  className={`${styles.panel} ${styles.panelLavender} ${styles.revealSection}`}
                  aria-labelledby="faculty-support-h"
                >
                  <div className={styles.panelHead}>
                    <span className={styles.pillLavender}>Institution &amp; Academic Oversight</span>
                    <h2 id="faculty-support-h" className={styles.sectionHeading}>
                      Institution &amp; Academic Information.
                    </h2>
                    <span className={styles.headingRule} aria-hidden="true" />
                    <p className={styles.sectionLead}>
                      Academic delivery and learner support details for this programme. Individual
                      faculty rosters are displayed when published by the partner institution.
                    </p>
                  </div>

                  <div className={styles.grid3}>
                    <article className={styles.card}>
                      <h3 className={styles.cardTitle}>Partner Institution</h3>
                      <p className={styles.cardStrong}>{program.university}</p>
                      <p className={styles.cardText}>
                        Oversees academic standards, curriculum delivery, and qualification awarding.
                      </p>
                    </article>
                    <article className={styles.card}>
                      <h3 className={styles.cardTitle}>Academic Qualification</h3>
                      <p className={styles.cardStrong}>{viewModel.qualificationLabel}</p>
                      <p className={styles.cardText}>
                        Structured {program.months}-month programme in {program.field} (
                        {viewModel.modeLabel}).
                      </p>
                    </article>
                    <article className={styles.card}>
                      <h3 className={styles.cardTitle}>Faculty Information</h3>
                      <p className={styles.cardStrong}>Verified faculty profiles pending publication</p>
                      <p className={styles.cardText}>
                        Confirmed instructor assignments and office-hour schedules are shared upon
                        enrolment.
                      </p>
                    </article>
                  </div>

                  <div className={`${styles.card} ${styles.supportCard}`}>
                    <img
                      src={COURSE_ADVISOR_PHOTO}
                      alt="Academic advisor guiding a SkillsPath learner"
                      decoding="async"
                      onError={(e) => {
                        if (e.currentTarget.dataset.fallbackApplied === '1') return;
                        e.currentTarget.dataset.fallbackApplied = '1';
                        e.currentTarget.src = getCourseFallbackImage(program);
                      }}
                    />
                    <div>
                      <h3 className={styles.cardTitle}>Academic Guidance &amp; Learner Support</h3>
                      <p className={styles.cardText}>
                        Enrolled learners receive structured academic guidance, assignment feedback,
                        and progress tracking through the SkillsPath platform alongside responsive
                        learner support.
                      </p>
                    </div>
                  </div>
                </section>

                {/* 10. ELIGIBILITY & SELF-CHECK */}
                <section
                  id="eligibility-section"
                  data-reveal
                  className={`${styles.panel} ${styles.panelDotted} ${styles.revealSection}`}
                  aria-labelledby="elig-h"
                >
                  <div className={styles.panelHead}>
                    <span className={styles.pillLavender}>Entry Criteria &amp; Self-Check</span>
                    <h2 id="elig-h" className={styles.sectionHeading}>
                      Eligibility &amp; Admission Requirements.
                    </h2>
                    <span className={styles.headingRule} aria-hidden="true" />
                  </div>

                  <div className={styles.grid2}>
                    <div className={styles.card}>
                      <h3 className={styles.cardTitle}>Academic &amp; Degree Requirements</h3>
                      <ul className={styles.dotList}>
                        <li>
                          <span className={styles.dotMarker} aria-hidden="true" />
                          <span>
                            <strong>Minimum Qualification:</strong>{' '}
                            {content.programmeInfo?.eligibility ||
                              'Bachelor’s degree from a recognised institution.'}
                          </span>
                        </li>
                        <li>
                          <span className={styles.dotMarker} aria-hidden="true" />
                          <span>
                            <strong>Assessment:</strong>{' '}
                            {content.programmeInfo?.assessmentMethod ||
                              'Coursework, case assignments, and end-of-term evaluation.'}
                          </span>
                        </li>
                        <li>
                          <span className={styles.dotMarker} aria-hidden="true" />
                          <span>
                            <strong>Learning Format:</strong>{' '}
                            {content.programmeInfo?.learningMode || viewModel.modeLabel}
                          </span>
                        </li>
                      </ul>
                    </div>

                    <div className={styles.card}>
                      <h3 className={styles.cardTitle}>Required Documents &amp; Process</h3>
                      <ul className={styles.dotList}>
                        {viewModel.requiredDocs.map((doc) => (
                          <li key={doc}>
                            <span className={styles.dotMarker} aria-hidden="true" />
                            <span>{doc}</span>
                          </li>
                        ))}
                        <li>
                          <span className={styles.dotMarker} aria-hidden="true" />
                          <span>
                            <strong>Process:</strong> Apply online, upload documents, await admission
                            review, then complete enrolment.
                          </span>
                        </li>
                      </ul>
                    </div>
                  </div>

                  <div className={`${styles.card} ${styles.selfcheckCard}`}>
                    <div className={styles.selfcheckHead}>
                      <div>
                        <h3 className={styles.cardTitle}>Eligibility Self-Check</h3>
                        <p className={styles.cardText}>
                          Informational tool only — not an official admission decision.
                        </p>
                      </div>
                      <span className={styles.selfcheckCounter} aria-live="polite">
                        {checkedCount} of {eligTotal} ready
                      </span>
                    </div>

                    <div className={styles.checklistGrid}>
                      {(viewModel.eligibilityChecklist || []).map((labelText, idx) => (
                        <label key={`elig-${idx}`} className={styles.checkTile}>
                          <input
                            type="checkbox"
                            checked={!!eligChecks[idx]}
                            onChange={() =>
                              setEligChecks((prev) => prev.map((v, i) => (i === idx ? !v : v)))
                            }
                          />
                          <span>{labelText}</span>
                        </label>
                      ))}
                    </div>

                    <div className={`${styles.eligStatus} ${eligStatus.cls}`} role="status">
                      {eligStatus.text}
                    </div>

                    <div>
                      <Link to={applyPath} className={`${styles.btn} ${styles.btnPrimary}`}>
                        <span>Apply Now</span>
                        <IconSvg name="arrow-right" />
                      </Link>
                    </div>
                  </div>
                </section>

                {/* 11. FEES */}
                <section
                  id="fees-section"
                  data-reveal
                  className={`${styles.panel} ${styles.panelLavender} ${styles.revealSection}`}
                  aria-labelledby="fees-section-h"
                >
                  <div className={styles.panelHeadRow}>
                    <div className={styles.panelHead}>
                      <span className={styles.pillLavender}>Fees &amp; Financial Information</span>
                      <h2 id="fees-section-h" className={styles.sectionHeading}>
                        Transparent Programme Investment.
                      </h2>
                      <span className={styles.headingRule} aria-hidden="true" />
                    </div>

                    {hasUsdPricing && (
                      <div className={styles.currencyToggle} role="group" aria-label="Configured pricing region">
                        <button
                          type="button"
                          aria-pressed={feeRegion === 'inr'}
                          className={`${styles.currencyBtn} ${feeRegion === 'inr' ? styles.currencyBtnActive : ''}`}
                          onClick={() => setFeeRegion('inr')}
                        >
                          India (INR)
                        </button>
                        <button
                          type="button"
                          aria-pressed={feeRegion === 'usd'}
                          className={`${styles.currencyBtn} ${feeRegion === 'usd' ? styles.currencyBtnActive : ''}`}
                          onClick={() => setFeeRegion('usd')}
                        >
                          International (USD)
                        </button>
                      </div>
                    )}
                  </div>

                  <div className={`${styles.card} ${styles.feeHeroCard}`}>
                    <span className={styles.metaKicker}>
                      Total Programme Fee (Configured {feePricing.currency} Schedule)
                    </span>
                    <div className={styles.feeLargeAmt}>
                      {formatCurrencyAmount(feePricing.totalFee, activeCountryForFee)}{' '}
                      <span className={styles.feeSampleTag}>(Sample)</span>
                    </div>
                    <p className={styles.cardText}>
                      {feeRegion === 'inr'
                        ? 'Configured India pricing in INR. No arbitrary currency conversion is applied.'
                        : 'Configured international pricing in USD where supported. No arbitrary currency conversion is applied.'}
                    </p>
                    {viewModel.semesters.length > 0 && (
                      <div className={styles.feeBreakdown}>
                        <strong>
                          Sample Semester/Term Breakdown ({viewModel.semesters.length} terms):
                        </strong>{' '}
                        {viewModel.semesters
                          .map((sem, idx) => {
                            const count = viewModel.semesters.length;
                            const base = Math.floor(Number(feePricing.totalFee || 0) / count);
                            const amt =
                              idx === count - 1
                                ? Number(feePricing.totalFee || 0) - base * (count - 1)
                                : base;
                            return `${sem.label || `Term ${idx + 1}`}: ${formatCurrencyAmount(amt, activeCountryForFee)}`;
                          })
                          .join(' · ')}{' '}
                        (Reconciles to{' '}
                        {formatCurrencyAmount(feePricing.totalFee, activeCountryForFee)};
                        simulated/demo payments only.)
                      </div>
                    )}
                  </div>

                  <div className={styles.grid2}>
                    <div className={styles.card}>
                      <h3 className={styles.cardTitle}>Payment Timing</h3>
                      <p className={styles.cardText}>
                        Fee payment is enabled only after your admission application is reviewed and
                        approved by the admissions team.
                      </p>
                    </div>
                    <div className={styles.card}>
                      <h3 className={styles.cardTitle}>What the Fee Covers</h3>
                      <p className={styles.cardText}>
                        Access to structured online learning materials, recorded sessions,
                        assessments, and learner support for the programme duration.
                      </p>
                    </div>
                    <div className={styles.card}>
                      <h3 className={styles.cardTitle}>Instalment &amp; Additional Charges</h3>
                      <p className={styles.cardText}>
                        Any applicable instalment schedules or additional charges are confirmed by
                        the partner institution prior to payment.
                      </p>
                    </div>
                    <div className={styles.card}>
                      <h3 className={styles.cardTitle}>Refund &amp; Cancellation</h3>
                      <p className={styles.cardText}>
                        Governed by the published SkillsPath and institution refund policy prior to
                        cohort commencement.
                      </p>
                    </div>
                  </div>
                </section>

                {/* 12. ADMISSION STEPS */}
                <section
                  id="admission-process"
                  data-reveal
                  className={`${styles.panel} ${styles.panelPeach} ${styles.revealSection}`}
                  aria-labelledby="admission-process-h"
                >
                  <div className={styles.panelHead}>
                    <span className={styles.pillLavender}>Admission Workflow</span>
                    <h2 id="admission-process-h" className={styles.sectionHeading}>
                      How the Admission Process Works.
                    </h2>
                    <span className={styles.headingRule} aria-hidden="true" />
                  </div>

                  <ol className={styles.timeline}>
                    {viewModel.admissionSteps.map((st) => (
                      <li key={st.step} className={styles.timelineItem}>
                        <span className={styles.timelineCircle} aria-hidden="true">
                          {st.step}
                        </span>
                        <div className={`${styles.card} ${styles.timelineCard}`}>
                          <h3 className={styles.cardTitle}>{st.title}</h3>
                          <p className={styles.cardText}>{st.desc}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </section>

                {/* 13. FAQS */}
                <section
                  id="faq-section"
                  data-reveal
                  className={`${styles.panel} ${styles.panelDotted} ${styles.revealSection}`}
                  aria-labelledby="course-faq-h"
                >
                  <div className={styles.panelHead}>
                    <span className={styles.pillLavender}>Programme FAQs</span>
                    <h2 id="course-faq-h" className={styles.sectionHeading}>
                      Frequently Asked Questions.
                    </h2>
                    <span className={styles.headingRule} aria-hidden="true" />
                  </div>

                  <div className={styles.accordionStack}>
                    {viewModel.faqs.map((item, idx) => {
                      const isOpen = openFaqIdx === idx;
                      return (
                        <div key={item.q} className={styles.accordionCard}>
                          <button
                            type="button"
                            className={styles.accordionTrigger}
                            aria-expanded={isOpen}
                            aria-controls={`cfaq-${idx}`}
                            onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                          >
                            <span className={styles.accordionTitle}>{item.q}</span>
                            <IconSvg
                              name="chevron-down"
                              className={`${styles.chevron} ${isOpen ? styles.chevronOpen : ''}`}
                            />
                          </button>
                          {isOpen && (
                            <div id={`cfaq-${idx}`} className={`${styles.faqBody} ${styles.accordionFade}`}>
                              {item.a}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* 14. RELATED PROGRAMMES */}
                {relatedProgrammes.length > 0 && (
                  <section
                    id="related-programmes"
                    data-reveal
                    className={`${styles.panel} ${styles.revealSection}`}
                    aria-labelledby="related-prog-h"
                  >
                    <div className={styles.panelHead}>
                      <span className={styles.pillLavender}>Continue Exploring</span>
                      <h2 id="related-prog-h" className={styles.sectionHeading}>
                        Related Programmes.
                      </h2>
                      <span className={styles.headingRule} aria-hidden="true" />
                    </div>

                    <div className={styles.grid3}>
                      {relatedProgrammes.map((rel) => (
                        <Link
                          key={rel.slug}
                          to={`/courses/${rel.slug}`}
                          className={`${styles.card} ${styles.relatedCard}`}
                        >
                          <div>
                            <span className={styles.pillLavender}>{rel.degree || rel.level}</span>
                            <h3 className={styles.cardTitle}>{rel.title}</h3>
                            <p className={styles.cardText}>
                              {rel.months} Months · {rel.university}
                            </p>
                          </div>
                          <span className={styles.relatedLink}>
                            <span>View Programme Details</span>
                            <IconSvg name="arrow-right" />
                          </span>
                        </Link>
                      ))}
                    </div>
                  </section>
                )}

                {/* 15. CLOSING BANNER */}
                <section
                  id="closing-banner"
                  data-reveal
                  className={`${styles.closingBanner} ${styles.revealSection}`}
                  aria-labelledby="final-apply-h"
                >
                  <h2 id="final-apply-h" className={styles.closingTitle}>
                    Your Next Chapter Starts Here.
                  </h2>
                  <p className={styles.closingLead}>
                    Explore the programme, understand your options and take the next step towards
                    your academic goals.
                  </p>
                  <div className={styles.closingActions}>
                    <Link to={applyPath} className={`${styles.btn} ${styles.btnPrimary}`}>
                      <span>Apply Now</span>
                      <IconSvg name="arrow-right" />
                    </Link>
                    <Link to={enquirePath} className={`${styles.btn} ${styles.btnHeroGhost}`}>
                      <span>Enquire About Programme</span>
                    </Link>
                  </div>
                </section>
              </div>

              {/* RIGHT 300px STICKY FEE CARD */}
              <aside className={styles.sidebar} aria-label="Programme fee and quick actions">
                <div className={styles.stickyFeeCard}>
                  <span className={styles.metaKicker}>
                    Total Programme Fee ({feePricing.currency})
                  </span>
                  <div className={styles.stickyPrice}>
                    {formatCurrencyAmount(feePricing.totalFee, activeCountryForFee)}
                  </div>
                  <p className={styles.stickySub}>
                    {viewModel.qualificationLabel} · {program.months} Months · {viewModel.modeLabel}
                  </p>

                  {hasUsdPricing && (
                    <div className={styles.currencyToggle} role="group" aria-label="Select fee currency">
                      <button
                        type="button"
                        aria-pressed={feeRegion === 'inr'}
                        className={`${styles.currencyBtn} ${feeRegion === 'inr' ? styles.currencyBtnActive : ''}`}
                        onClick={() => setFeeRegion('inr')}
                      >
                        INR
                      </button>
                      <button
                        type="button"
                        aria-pressed={feeRegion === 'usd'}
                        className={`${styles.currencyBtn} ${feeRegion === 'usd' ? styles.currencyBtnActive : ''}`}
                        onClick={() => setFeeRegion('usd')}
                      >
                        USD
                      </button>
                    </div>
                  )}

                  <div className={styles.stickyActions}>
                    <Link to={applyPath} className={`${styles.btn} ${styles.btnPrimary} ${styles.btnFull}`}>
                      <span>Apply Now</span>
                      <IconSvg name="arrow-right" />
                    </Link>
                    <button
                      type="button"
                      className={`${styles.btn} ${styles.btnOutline} ${styles.btnFull}`}
                      onClick={() => scrollToSection('curriculum-section')}
                    >
                      <span>View Curriculum</span>
                    </button>
                  </div>

                  <ul className={styles.stickyHighlights}>
                    <li>
                      <IconSvg name="check" className={styles.bulletIconSuccess} />
                      <span>{viewModel.semesters.length} structured terms</span>
                    </li>
                    <li>
                      <IconSvg name="check" className={styles.bulletIconSuccess} />
                      <span>{program.university}</span>
                    </li>
                    <li>
                      <IconSvg name="check" className={styles.bulletIconSuccess} />
                      <span>Payment after admission approval</span>
                    </li>
                  </ul>
                </div>
              </aside>
            </div>
          </div>
        </div>
      </main>

      <Footer variant="navy" />
    </div>
  );
}
