import { Suspense, lazy, useEffect, useRef } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import HomePage from './pages/HomePage';
import NotFoundPage from './pages/NotFoundPage';
import JourneySteps from './components/JourneySteps';
import AdmissionsSection from './components/AdmissionsSection';
import AuroraClosingSections from './components/AuroraClosingSections';
import { RequireRole } from './components/portal/PortalLayout';
import { PROGRAMS } from './data/programs';

const CoursesPage = lazy(() => import('./pages/CoursesPage'));
const CourseDetailPage = lazy(() => import('./pages/CourseDetailPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const DegreePage = lazy(() => import('./pages/DegreePage'));
const ProgramPage = lazy(() => import('./pages/ProgramPage'));

// Code-split additional public, auth, Learner Portal, and Smart Campus routes (Phase 1)
const AdmissionsPublicPage = lazy(() =>
  import('./pages/public/PublicPages').then((m) => ({ default: m.AdmissionsPublicPage }))
);
const EligibilityPublicPage = lazy(() =>
  import('./pages/public/PublicPages').then((m) => ({ default: m.EligibilityPublicPage }))
);
const FeesPublicPage = lazy(() =>
  import('./pages/public/PublicPages').then((m) => ({ default: m.FeesPublicPage }))
);
const FaqPublicPage = lazy(() =>
  import('./pages/public/PublicPages').then((m) => ({ default: m.FaqPublicPage }))
);
const StoriesPublicPage = lazy(() =>
  import('./pages/public/PublicPages').then((m) => ({ default: m.StoriesPublicPage }))
);
const FacultyPublicPage = lazy(() =>
  import('./pages/public/PublicPages').then((m) => ({ default: m.FacultyPublicPage }))
);
const TermsPage = lazy(() =>
  import('./pages/public/PublicPages').then((m) => ({ default: m.TermsPage }))
);
const PrivacyPage = lazy(() =>
  import('./pages/public/PublicPages').then((m) => ({ default: m.PrivacyPage }))
);
const UniversitiesPage = lazy(() =>
  import('./pages/public/Batch2Pages').then((m) => ({ default: m.UniversitiesPage }))
);
const ScholarshipsPage = lazy(() =>
  import('./pages/public/Batch2Pages').then((m) => ({ default: m.ScholarshipsPage }))
);
const CareersPage = lazy(() =>
  import('./pages/public/Batch2Pages').then((m) => ({ default: m.CareersPage }))
);
const ResourcesPage = lazy(() =>
  import('./pages/public/Batch2Pages').then((m) => ({ default: m.ResourcesPage }))
);
const VerifyCertificatePage = lazy(() =>
  import('./pages/public/Batch2Pages').then((m) => ({ default: m.VerifyCertificatePage }))
);

const LoginPage = lazy(() =>
  import('./pages/auth/AuthPages').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('./pages/auth/AuthPages').then((m) => ({ default: m.RegisterPage }))
);
const ForgotPasswordPage = lazy(() =>
  import('./pages/auth/AuthPages').then((m) => ({ default: m.ForgotPasswordPage }))
);

const StudentDashboardPage = lazy(() =>
  import('./pages/student/StudentPortalPages').then((m) => ({ default: m.StudentDashboardPage }))
);
const StudentProfilePage = lazy(() =>
  import('./pages/student/StudentPortalPages').then((m) => ({ default: m.StudentProfilePage }))
);
const AdmissionApplicationPage = lazy(() =>
  import('./pages/student/StudentPortalPages').then((m) => ({ default: m.AdmissionApplicationPage }))
);
const ApplicationTrackingPage = lazy(() =>
  import('./pages/student/StudentPortalPages').then((m) => ({ default: m.ApplicationTrackingPage }))
);
const StudentPaymentsPage = lazy(() =>
  import('./pages/student/StudentPortalPages').then((m) => ({ default: m.StudentPaymentsPage }))
);
const StudentEnrollmentsPage = lazy(() =>
  import('./pages/student/StudentPortalPages').then((m) => ({ default: m.StudentEnrollmentsPage }))
);

const SmartCampusDashboardPage = lazy(() =>
  import('./pages/campus/SmartCampusPages').then((m) => ({ default: m.SmartCampusDashboardPage }))
);
const CourseClassroomPage = lazy(() =>
  import('./pages/campus/SmartCampusPages').then((m) => ({ default: m.CourseClassroomPage }))
);

function upsertMeta(attrName, attrValue, content) {
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href) {
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

const SEO_ROUTE_MAP = {
  '/': {
    title: 'SkillsPath University – Online MBA & Postgraduate Diplomas',
    description:
      'Explore flexible online and hybrid MBA programmes and Postgraduate Diplomas from partner institutions on SkillsPath.',
    canonical: '/',
  },
  '/courses': {
    title: 'Courses · SkillsPath University',
    description:
      'Browse and compare all 10 MBA and Postgraduate Diploma tracks across Management, Finance, Analytics & AI, Marketing, and Technology.',
    canonical: '/courses',
  },
  '/programs': {
    title: 'Courses · SkillsPath University',
    description:
      'Browse and compare MBA and Postgraduate Diploma courses offered across SkillsPath.',
    canonical: '/courses',
  },
  '/about': {
    title: 'About SkillsPath · SkillsPath University',
    description:
      'Learn about the SkillsPath flexible online and hybrid learning model, partner institutions and academic support approach.',
    canonical: '/about',
  },
  '/contact': {
    title: 'Contact & Admissions Enquiry · SkillsPath University',
    description:
      'Prepare a programme, fee, syllabus or verification enquiry for the SkillsPath admissions team.',
    canonical: '/contact',
  },
  '/admissions': {
    title: 'Admissions Guide · SkillsPath University',
    description:
      'Step-by-step admissions guide from programme selection and eligibility check through document submission and onboarding.',
    canonical: '/admissions',
  },
  '/eligibility': {
    title: 'Programme Eligibility Criteria · SkillsPath University',
    description:
      'Review indicative academic degree and experience prerequisites across all MBA and Postgraduate Diploma tracks.',
    canonical: '/eligibility',
  },
  '/fees': {
    title: 'Fees & Country Pricing · SkillsPath University',
    description:
      'Inspect country-specific tuition schedules across 9 markets and estimate 0% monthly instalment options.',
    canonical: '/fees',
  },
  '/faq': {
    title: 'Frequently Asked Questions · SkillsPath University',
    description:
      'Answers covering SkillsPath programmes, eligibility, admissions, fees, scholarships, learning formats and certificate verification.',
    canonical: '/faq',
  },
  '/stories': {
    title: 'Student Stories (Sample Preview) · SkillsPath University',
    description:
      'Sample graduate and cohort perspectives illustrating flexible study alongside full-time work.',
    canonical: '/stories',
  },
  '/faculty-info': {
    title: 'Faculty & Academic Advisors · SkillsPath University',
    description:
      'Overview of sample faculty and practitioner support across SkillsPath postgraduate programmes.',
    canonical: '/faculty-info',
  },
  '/universities': {
    title: 'Universities & Partners · SkillsPath University',
    description:
      'Explore partner institutions listed across SkillsPath MBA and Postgraduate Diploma tracks and review institutional status.',
    canonical: '/universities',
  },
  '/scholarships': {
    title: 'Scholarships & Financial Aid · SkillsPath University',
    description:
      'Learn about merit, leadership, need-based financial support categories and 0% monthly instalment previews.',
    canonical: '/scholarships',
  },
  '/careers': {
    title: 'Careers & Career Support · SkillsPath University',
    description:
      'Discover CV review, portfolio clinics, interview readiness and career alignment pathways across MBA and Diploma domains.',
    canonical: '/careers',
  },
  '/resources': {
    title: 'Resources & Guides · SkillsPath University',
    description:
      'Search programme guides, admission checklists, curriculum outlines and financial planning calculators.',
    canonical: '/resources',
  },
  '/verify': {
    title: 'Certificate Verification · SkillsPath University',
    description:
      'Validate Certificate ID formatting and view current credential verification status and instructions.',
    canonical: '/verify',
  },
  '/degree': {
    title: 'Degree Validity · SkillsPath University',
    description:
      'Understand credential verification concepts and degree information for SkillsPath postgraduate tracks.',
    canonical: '/degree',
  },
  '/degree-validity': {
    title: 'Degree Validity · SkillsPath University',
    description:
      'Understand credential verification concepts and degree information for SkillsPath postgraduate tracks.',
    canonical: '/degree',
  },
  '/program': {
    title: 'Program Overview · SkillsPath University',
    description:
      'Review two-year MBA progression, sample faculty, achievements and tuition table overview.',
    canonical: '/program',
  },
  '/program-overview': {
    title: 'Program Overview · SkillsPath University',
    description:
      'Review two-year MBA progression, sample faculty, achievements and tuition table overview.',
    canonical: '/program',
  },
  '/terms': {
    title: 'Terms & Conditions (Draft) · SkillsPath University',
    description:
      'Draft platform terms covering website usage, programme outlines, enquiry previews and disclaimers.',
    canonical: '/terms',
  },
  '/privacy': {
    title: 'Privacy Policy (Draft) · SkillsPath University',
    description:
      'Draft privacy notice detailing local browser preview storage and form data usage on SkillsPath.',
    canonical: '/privacy',
  },
  '/login': {
    title: 'Sign In · SkillsPath University',
    description: 'Sign in to continue your SkillsPath application preview.',
    canonical: '/login',
  },
  '/register': {
    title: 'Register · SkillsPath University',
    description: 'Create a learner account preview to begin an MBA or Diploma application.',
    canonical: '/register',
  },
  '/forgot-password': {
    title: 'Reset Password · SkillsPath University',
    description: 'Demo password recovery workflow for SkillsPath accounts.',
    canonical: '/forgot-password',
  },
};

function ScrollAndTitleManager() {
  const location = useLocation();
  const hasMountedRef = useRef(false);

  useEffect(() => {
    const p = location.pathname.toLowerCase();
    let meta = SEO_ROUTE_MAP[p];

    if (!meta && p.startsWith('/courses/')) {
      const param = p.slice('/courses/'.length).replace(/\/+$/, '');
      const found = PROGRAMS.find(
        (c) => c.slug.toLowerCase() === param || String(c.id) === param
      );
      if (found) {
        meta = {
          title: `${found.title} · SkillsPath University`,
          description: `${found.degree} (${found.months} months, ${found.hybrid ? 'Online & Hybrid' : 'Online'}) from ${found.university}. ${found.tagline}`,
          canonical: `/courses/${found.slug}`,
        };
      } else {
        meta = {
          title: 'Course Details · SkillsPath University',
          description: 'Inspect postgraduate MBA and Diploma curriculum, outcomes, fees and admissions.',
          canonical: p,
        };
      }
    } else if (!meta && (p.startsWith('/student') || p === '/apply')) {
      meta = {
        title: 'Student Portal · SkillsPath University',
        description: 'Applicant and learner portal workflow.',
        canonical: p,
      };
    } else if (!meta && p.startsWith('/campus')) {
      meta = {
        title: 'Smart Campus · SkillsPath University',
        description: 'Digital learning workspace on SkillsPath.',
        canonical: p,
      };
    } else if (!meta) {
      meta = {
        title: 'Page Not Found · SkillsPath University',
        description: 'The requested SkillsPath University page could not be found.',
        canonical: p,
      };
    }

    const origin = window.location?.origin || '';
    const canonicalUrl = `${origin}${meta.canonical}`;

    document.title = meta.title;
    upsertMeta('name', 'description', meta.description);
    upsertMeta('property', 'og:title', meta.title);
    upsertMeta('property', 'og:description', meta.description);
    upsertMeta('property', 'og:type', 'website');
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertCanonical(canonicalUrl);
  }, [location.pathname]);

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }

    const isInitialMount = !hasMountedRef.current;
    hasMountedRef.current = true;

    const navEntry = performance.getEntriesByType?.('navigation')?.[0];
    const isReload = isInitialMount && navEntry?.type === 'reload';

    if (isReload && location.pathname === '/' && location.hash) {
      window.history.replaceState(null, '', `${location.pathname}${location.search}`);
      const raf = window.requestAnimationFrame(() => window.scrollTo(0, 0));
      return () => window.cancelAnimationFrame(raf);
    }

    const hashId = location.hash ? location.hash.slice(1) : '';
    const raf = window.requestAnimationFrame(() => {
      if (hashId) {
        const target = document.getElementById(hashId);
        if (target) {
          target.scrollIntoView({ behavior: isInitialMount ? 'auto' : 'smooth', block: 'start' });
          return;
        }
      }
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    });

    return () => window.cancelAnimationFrame(raf);
  }, [location.pathname, location.hash, location.search]);

  return null;
}

function RoutedApp() {
  const location = useLocation();
  const navigate = useNavigate();

  const params = new URLSearchParams(location.search);
  const preview = params.get('preview');
  const pageParam = (params.get('page') || '').toLowerCase();

  if (preview === 'journey-steps') {
    return (
      <main id="top">
        <JourneySteps />
      </main>
    );
  }

  if (preview === 'admissions') {
    return (
      <main id="top">
        <AdmissionsSection headingTag="h1" />
      </main>
    );
  }

  if (preview === 'aurora') {
    return (
      <main id="top">
        <AuroraClosingSections onNavigate={(href) => navigate(href)} />
      </main>
    );
  }

  if (pageParam === 'degree') {
    return <DegreePage onNavigate={(href) => navigate(href)} />;
  }

  if (pageParam === 'program') {
    return <ProgramPage onNavigate={(href) => navigate(href)} />;
  }

  return (
    <>
      <ScrollAndTitleManager />
      <Suspense
        fallback={
          <div style={{ padding: '110px 24px', textAlign: 'center', fontFamily: 'sans-serif' }}>
            Loading page...
          </div>
        }
      >
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/courses" element={<CoursesPage />} />
          <Route path="/courses/:courseId" element={<CourseDetailPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/admissions" element={<AdmissionsPublicPage />} />
          <Route path="/eligibility" element={<EligibilityPublicPage />} />
          <Route path="/fees" element={<FeesPublicPage />} />
          <Route path="/faq" element={<FaqPublicPage />} />
          <Route path="/stories" element={<StoriesPublicPage />} />
          <Route path="/faculty-info" element={<FacultyPublicPage />} />
          <Route path="/universities" element={<UniversitiesPage />} />
          <Route path="/scholarships" element={<ScholarshipsPage />} />
          <Route path="/careers" element={<CareersPage />} />
          <Route path="/resources" element={<ResourcesPage />} />
          <Route path="/verify" element={<VerifyCertificatePage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />

          {/* Secondary / Alias Routes */}
          <Route path="/programs" element={<Navigate to="/courses" replace />} />
          <Route path="/degree" element={<DegreePage onNavigate={(href) => navigate(href)} />} />
          <Route path="/degree-validity" element={<Navigate to="/degree" replace />} />
          <Route path="/program" element={<ProgramPage onNavigate={(href) => navigate(href)} />} />
          <Route path="/program-overview" element={<Navigate to="/program" replace />} />

          {/* Authentication Routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />

          {/* Student Portal & Admissions */}
          <Route
            path="/apply"
            element={
              <RequireRole allowedRoles={['student']}>
                <AdmissionApplicationPage />
              </RequireRole>
            }
          />
          <Route
            path="/student"
            element={
              <RequireRole allowedRoles={['student']}>
                <StudentDashboardPage />
              </RequireRole>
            }
          />
          <Route
            path="/student/profile"
            element={
              <RequireRole allowedRoles={['student']}>
                <StudentProfilePage />
              </RequireRole>
            }
          />
          <Route
            path="/student/apply"
            element={
              <RequireRole allowedRoles={['student']}>
                <AdmissionApplicationPage />
              </RequireRole>
            }
          />
          <Route
            path="/student/applications"
            element={
              <RequireRole allowedRoles={['student']}>
                <ApplicationTrackingPage />
              </RequireRole>
            }
          />
          <Route
            path="/student/payments"
            element={
              <RequireRole allowedRoles={['student']}>
                <StudentPaymentsPage />
              </RequireRole>
            }
          />
          <Route
            path="/student/payment/:applicationId"
            element={
              <RequireRole allowedRoles={['student']}>
                <StudentPaymentsPage />
              </RequireRole>
            }
          />
          <Route
            path="/student/enrollments"
            element={
              <RequireRole allowedRoles={['student']}>
                <StudentEnrollmentsPage />
              </RequireRole>
            }
          />

          {/* Smart Campus LMS */}
          <Route
            path="/campus"
            element={
              <RequireRole allowedRoles={['student']}>
                <SmartCampusDashboardPage />
              </RequireRole>
            }
          />
          <Route
            path="/campus/course/:courseId"
            element={
              <RequireRole allowedRoles={['student']}>
                <CourseClassroomPage />
              </RequireRole>
            }
          />

          {/* Catch-all 404 */}
          <Route path="*" element={<NotFoundPage missingPath={location.pathname} />} />
        </Routes>
      </Suspense>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <RoutedApp />
    </BrowserRouter>
  );
}
