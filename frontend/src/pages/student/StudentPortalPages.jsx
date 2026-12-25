import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowUpRight,
  BadgeCheck,
  BookOpen,
  Bookmark,
  CheckCircle2,
  Clock,
  Compass,
  FilePlus2,
  FileText,
  GraduationCap,
  Sparkles,
  User,
  UserCheck,
} from 'lucide-react';
import { IntegratedAccountLayout } from '../../components/portal/PortalLayout';
import AccountSecuritySection from '../../components/student/AccountSecuritySection';
import StitchDashboardShell from '../../components/student/StitchDashboardShell';
import { usePlatform } from '../../context/PlatformContext';
import {
  formatCurrencyAmount,
  getCountryConfig,
  listSupportedCountries,
} from '../../services/countryCurrencyService';
import {
  fetchApplicationByIdApi,
  fetchApplicationDocumentsApi,
  fetchApplicationsApi,
  fetchAuthProfileApi,
  fetchCandidateEntitlementsApi,
  fetchCandidateReceiptHtmlApi,
  fetchCandidateReceiptsApi,
  fetchEnrollmentsApi,
  fetchNotificationPreferencesApi,
  fetchNotificationsApi,
  fetchPaymentsApi,
  fetchPublicOfferingsCatalogApi,
  getDocumentDownloadUrl,
  markNotificationReadApi,
  processPaymentApi,
  resubmitApplicationDocsApi,
  saveApplicationDraftApi,
  setSavedCourseStageApi,
  submitApplicationApi,
  updateAuthProfileApi,
  updateNotificationPreferencesApi,
  uploadApplicationDocumentApi,
} from '../../api/backendApi';
import { CandidateDiscoveryTools } from '../../components/student/CandidateDiscoveryTools';
import { openPrintableReceiptByFetcher } from '../../utils/printReceipt';
import { resolveCoursePricing } from '../../services/coursePricingService';
import { getCourseMedia } from '../../data/courseMedia';
import { navigateFromCardClick } from '../../utils/cardNavigation';
import { computeCandidateProfileCompletion } from '../../utils/profileCompletion';
import {
  admissionsService,
  coursesService,
  documentsService,
  enrollmentsService,
  notificationsService,
  paymentsService,
  studentService,
  usePublishedCourses,
} from '../../services/domainServices';

export const STUDENT_NAV_ITEMS = [
  { to: '/student', label: 'Dashboard', end: true },
  { to: '/student/profile', label: 'My Profile & Country' },
  { to: '/student/apply', label: 'New Application' },
  { to: '/student/applications', label: 'Application Tracking' },
  { to: '/student/payments', label: 'Course Payments' },
  { to: '/student/enrollments', label: 'My Enrollments' },
  { to: '/campus', label: 'Smart Campus →' },
];

const DEMO_DOC_TYPES = [
  'Degree Certificate & Transcript',
  'Government Photo ID',
  'Updated CV / Resume',
];

const APPLICATION_STATUS_LABELS = {
  draft: 'Draft',
  submitted: 'Submitted',
  under_review: 'Under Review',
  more_info_required: 'More Info Required',
  approved: 'Approved',
  payment_pending: 'Payment Pending',
  rejected: 'Rejected',
  withdrawn: 'Withdrawn',
  enrolled: 'Enrolled',
};

const PENDING_APPLICATION_STATUSES = new Set([
  'submitted',
  'under_review',
  'more_info_required',
  'payment_pending',
]);

function statusLabel(status) {
  const key = String(status || '').toLowerCase();
  return APPLICATION_STATUS_LABELS[key] || String(status || '').replace(/_/g, ' ');
}

function formatShortDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

/* ---------- 1. Integrated Candidate My Dashboard ---------- */
export function StudentDashboardPage() {
  const { user, isApiSession, savedCourses, tick } = usePlatform();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadNonce, setReloadNonce] = useState(0);
  const [apiState, setApiState] = useState({
    applications: [],
    payments: [],
    receipts: [],
    enrollments: [],
    entitlements: [],
    notifications: [],
  });

  useEffect(() => {
    let cancelled = false;
    if (!isApiSession) {
      setLoading(false);
      return undefined;
    }
    setLoading(true);
    setError('');

    const safeFetch = (promise, key) =>
      promise.then(
        (data) => ({ ok: true, key, data }),
        (err) => ({ ok: false, key, err })
      );

    Promise.all([
      safeFetch(fetchApplicationsApi(), 'applications'),
      safeFetch(fetchPaymentsApi(), 'payments'),
      safeFetch(fetchCandidateReceiptsApi(), 'receipts'),
      safeFetch(fetchEnrollmentsApi(), 'enrollments'),
      safeFetch(fetchCandidateEntitlementsApi(), 'entitlements'),
      safeFetch(fetchNotificationsApi(), 'notifications'),
    ])
      .then((results) => {
        if (cancelled) return;
        const nextState = {
          applications: [],
          payments: [],
          receipts: [],
          enrollments: [],
          entitlements: [],
          notifications: [],
        };
        const failures = [];
        for (const res of results) {
          if (res.ok) {
            nextState[res.key] = Array.isArray(res.data) ? res.data : [];
          } else {
            failures.push(res.key);
          }
        }
        setApiState(nextState);
        if (failures.length > 0) {
          setError('Unable to load some dashboard data. Please retry.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isApiSession, user.id, tick, reloadNonce]);

  const completion = computeCandidateProfileCompletion(user);

  const rawApplications = isApiSession
    ? apiState.applications
    : admissionsService.listStudentApplications(user.id);
  const applications = (() => {
    const seen = new Set();
    const unique = [];
    for (const app of rawApplications) {
      const key = app?.id || app?.referenceId;
      if (!key || seen.has(key)) continue;
      seen.add(key);
      unique.push(app);
    }
    return unique.sort((a, b) => {
      const ta = new Date(a.submittedAt || a.createdAt || 0).getTime() || 0;
      const tb = new Date(b.submittedAt || b.createdAt || 0).getTime() || 0;
      return tb - ta;
    });
  })();

  const payments = isApiSession
    ? apiState.payments
    : paymentsService.listStudentPayments(user.id);
  const receipts = isApiSession ? apiState.receipts : [];
  const rawEnrollments = isApiSession
    ? apiState.enrollments
    : enrollmentsService.listStudentEnrollments(user.id);
  const enrollments = (() => {
    const seen = new Set();
    const unique = [];
    for (const enr of rawEnrollments) {
      const key = enr?.id || enr?.enrollmentNumber;
      if (!key || seen.has(key)) continue;
      seen.add(key);
      unique.push(enr);
    }
    return unique;
  })();
  const entitlements = isApiSession ? apiState.entitlements : [];
  const notifications = isApiSession
    ? apiState.notifications
    : notificationsService.listForUser(user.id);

  const totalApplicationsCount = applications.length;
  const pendingApplicationsCount = applications.filter((a) =>
    PENDING_APPLICATION_STATUSES.has(String(a.status || '').toLowerCase())
  ).length;
  const approvedApplicationsCount = applications.filter(
    (a) => String(a.status || '').toLowerCase() === 'approved'
  ).length;
  const draftApplicationsCount = applications.filter(
    (a) => String(a.status || '').toLowerCase() === 'draft'
  ).length;
  const confirmedEnrollmentsCount = enrollments.filter((e) =>
    ['active', 'completed'].includes(String(e.status || '').toLowerCase())
  ).length;

  const activeCourses = entitlements.filter(
    (e) =>
      Boolean(e.effectiveUnlocked) &&
      ['active', 'completed'].includes(String(e.enrollmentStatus || '').toLowerCase())
  );
  const succeededPaymentsCount = payments.filter((p) => p.status === 'succeeded').length;
  const savedCount = Array.isArray(savedCourses) ? savedCourses.length : 0;
  const unreadNotifs = notifications.filter((n) => !n.read).length;

  const approvedApp = applications.find((a) => a.status === 'approved');
  const submittedApp = applications.find((a) =>
    ['submitted', 'under_review', 'more_info_required', 'payment_pending'].includes(a.status)
  );
  const draftApp = applications.find((a) => a.status === 'draft');

  const stageMeta = (() => {
    if (activeCourses.length > 0 || confirmedEnrollmentsCount > 0) {
      return {
        badge: 'Enrolled Candidate',
        headline: 'Your enrolment is confirmed',
        summary: 'Access your active university programmes in My Learning or review your official receipts.',
        ctaLabel: 'Open My Learning →',
        ctaTo: '/student/courses',
      };
    }
    if (succeededPaymentsCount > 0 || receipts.length > 0) {
      return {
        badge: 'Payment Verified',
        headline: 'Payment verified — enrolment processing',
        summary: 'Your payment receipt is ready. Your programme entitlement will appear in My Learning once confirmed.',
        ctaLabel: 'View Payment Receipts →',
        ctaTo: '/student/receipts',
      };
    }
    if (approvedApp) {
      return {
        badge: 'Admission Approved',
        headline: `Approved for ${approvedApp.courseTitle}`,
        summary: 'Complete your tuition payment to confirm your university seat and unlock My Learning.',
        ctaLabel: 'Proceed to Payment →',
        ctaTo: `/student/payment/${approvedApp.id}`,
      };
    }
    if (submittedApp) {
      return {
        badge: 'Application Submitted',
        headline: `Tracking ${submittedApp.referenceId}`,
        summary:
          submittedApp.status === 'more_info_required'
            ? 'Additional documents were requested. Upload them in My Applications.'
            : 'Your application is under admissions review. Track updates and document status below.',
        ctaLabel: 'Track Application →',
        ctaTo: '/student/applications',
      };
    }
    if (draftApp) {
      return {
        badge: 'Draft Application',
        headline: `Resume your ${draftApp.courseTitle || 'university'} application`,
        summary: 'Complete the remaining steps and submit your application for admissions review.',
        ctaLabel: 'Resume Draft →',
        ctaTo: `/student/apply?draft=${encodeURIComponent(draftApp.id)}`,
      };
    }
    if (savedCount > 0) {
      return {
        badge: 'Exploring Programmes',
        headline: `You have ${savedCount} saved programme(s)`,
        summary: 'Compare your shortlisted programmes or start an application when ready.',
        ctaLabel: 'Review Saved Programmes →',
        ctaTo: '/student/saved',
      };
    }
    return {
      badge: 'Newly Registered',
      headline: 'Start your SkillsPath journey',
      summary:
        completion.percent < 100
          ? 'Complete your candidate profile and explore accredited university programmes.'
          : 'Your profile is ready. Explore accredited university programmes to begin.',
      ctaLabel: completion.percent < 100 ? 'Complete My Profile →' : 'Explore Programmes →',
      ctaTo: completion.percent < 100 ? '/student/profile' : '/courses',
    };
  })();

  const dashboardCards = [
    { to: '/courses', title: 'Explore Programmes', desc: 'Browse accredited degrees', icon: <Compass size={18} /> },
    { to: '/student/apply', title: 'Apply Now', desc: 'Start a new application', icon: <FilePlus2 size={18} /> },
    { to: '/student/profile', title: 'My Profile', desc: `${completion.percent}% complete`, icon: <User size={18} /> },
    { to: '/student/applications', title: 'My Applications', desc: `${totalApplicationsCount} total`, icon: <FileText size={18} /> },
    {
      to: '/student/courses',
      title: 'My Learning',
      desc: activeCourses.length > 0 ? `${activeCourses.length} unlocked` : 'Requires payment & enrolment',
      icon: <BookOpen size={18} />,
    },
    { to: '/student/saved', title: 'Saved Programmes', desc: `${savedCount} shortlisted`, icon: <Bookmark size={18} /> },
  ];

  const contactsVerified = Boolean(user.emailVerified && user.mobileVerified);
  const recentApplications = applications.slice(0, 5);
  const publishedCourses = usePublishedCourses();
  const featuredCourses = (publishedCourses.length > 0 ? publishedCourses : coursesService.listCourses()).slice(0, 3);
  const candidateDisplayName = String(user.fullName || 'Learner').trim() || 'Learner';

  return (
    <StitchDashboardShell
      heading={`Welcome back, ${candidateDisplayName}`}
      breadcrumb="Student Dashboard"
      unreadCount={unreadNotifs}
      savedCount={savedCount}
      appsCount={totalApplicationsCount}
      stageBadge={stageMeta.badge}
    >
      {error && (
        <div
          className="sp-notice-banner sp-notice-banner--err"
          role="alert"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}
        >
          <span>{error}</span>
          <button
            type="button"
            className="st-btn-outline"
            style={{ padding: '5px 12px', fontSize: '12.5px' }}
            onClick={() => setReloadNonce((n) => n + 1)}
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div style={{ display: 'grid', gap: '20px' }} aria-busy="true" aria-label="Loading dashboard">
          <div className="st-hero-grid">
            <div className="st-card st-skeleton" style={{ minHeight: '185px' }} />
            <div className="st-card st-skeleton" style={{ minHeight: '185px' }} />
          </div>
          <div className="st-metrics-grid">
            {[1, 2, 3, 4].map((idx) => (
              <div key={idx} className="st-metric-card st-skeleton" style={{ minHeight: '132px' }} />
            ))}
          </div>
        </div>
      ) : (
        <>
          <section className="st-hero-grid" aria-label="Welcome and profile completion">
            <article className="st-welcome-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span className="st-pill st-pill-lavender">
                  <Sparkles size={12} />
                  <span>{stageMeta.badge}</span>
                </span>
                <span className={`st-pill ${contactsVerified ? 'st-pill-success' : 'st-pill-warn'}`}>
                  {contactsVerified ? 'Verified Contacts' : 'Verification Pending'}
                </span>
              </div>
              <div>
                <h2>{stageMeta.headline}</h2>
                <p>{stageMeta.summary}</p>
              </div>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <Link to={stageMeta.ctaTo} className="st-btn-primary">
                  {stageMeta.ctaLabel}
                </Link>
                {!contactsVerified && (
                  <Link
                    to="/student/settings"
                    className="st-btn-outline"
                  >
                    Verify Email &amp; Mobile
                  </Link>
                )}
              </div>
            </article>

            <article className="st-card st-profile-card">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                  <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--st-accent-text)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                    Profile Completion
                  </div>
                  <span className="st-section-icon">
                    <UserCheck size={15} />
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', marginTop: '8px' }}>
                  <div style={{ fontSize: '34px', fontWeight: 800, color: 'var(--st-text-strong)', fontVariantNumeric: 'tabular-nums', lineHeight: 1.05 }}>
                    {completion.percent}%
                  </div>
                  <span className={`st-pill ${completion.percent === 100 ? 'st-pill-success' : 'st-pill-lavender'}`}>
                    {completion.percent === 100 ? 'Ready' : 'In Progress'}
                  </span>
                </div>
                <div className="st-progress-track">
                  <span className="st-progress-fill" style={{ width: `${completion.percent}%` }} />
                </div>
                <p style={{ margin: 0, fontSize: '13px', color: 'var(--st-muted)', lineHeight: 1.5 }}>
                  {completion.percent === 100
                    ? 'Your mandatory candidate profile is ready for university applications.'
                    : 'Complete your mandatory personal, address, and academic details.'}
                </p>
              </div>
              <Link to="/student/profile" className="st-btn-outline" style={{ width: '100%' }}>
                {completion.percent === 100 ? 'Review My Profile' : 'Complete Profile →'}
              </Link>
            </article>
          </section>

          <section className="st-metrics-grid" aria-label="Overview metrics">
            <article className="st-metric-card" data-metric="total-applications">
              <div className="st-metric-top">
                <span className="st-metric-label">Total Applications</span>
                <span className="st-section-icon">
                  <FileText size={16} />
                </span>
              </div>
              <div className="st-metric-value">{totalApplicationsCount}</div>
              <div className="st-metric-foot">
                {totalApplicationsCount === 0
                  ? 'No applications started yet'
                  : draftApplicationsCount > 0
                    ? `${draftApplicationsCount} draft(s) saved`
                    : 'All submitted applications'}
              </div>
            </article>

            <article className="st-metric-card" data-metric="pending-applications">
              <div className="st-metric-top">
                <span className="st-metric-label">Pending Applications</span>
                <span className="st-section-icon">
                  <Clock size={16} />
                </span>
              </div>
              <div className="st-metric-value">{pendingApplicationsCount}</div>
              <div className="st-metric-foot">
                {pendingApplicationsCount === 0 ? 'None awaiting review' : 'Under admissions review'}
              </div>
            </article>

            <article className="st-metric-card" data-metric="approved-applications">
              <div className="st-metric-top">
                <span className="st-metric-label">Approved Applications</span>
                <span className="st-section-icon">
                  <CheckCircle2 size={16} />
                </span>
              </div>
              <div className="st-metric-value">{approvedApplicationsCount}</div>
              <div className="st-metric-foot">
                {approvedApplicationsCount === 0 ? 'No pending offers' : 'Ready for tuition payment'}
              </div>
            </article>

            <article className="st-metric-card" data-metric="enrolled-programmes">
              <div className="st-metric-top">
                <span className="st-metric-label">Enrolled Programmes</span>
                <span className="st-section-icon">
                  <BadgeCheck size={16} />
                </span>
              </div>
              <div className="st-metric-value">{confirmedEnrollmentsCount}</div>
              <div className="st-metric-foot">
                {activeCourses.length} unlocked in My Learning
              </div>
            </article>
          </section>

          <section aria-labelledby="next-steps-heading" style={{ display: 'grid', gap: '14px' }}>
            <div className="st-section-header">
              <h2 id="next-steps-heading" className="st-section-title">
                Quick Actions
              </h2>
            </div>
            <div className="st-actions-grid">
              {dashboardCards.map((card) => (
                <Link key={card.to} to={card.to} className="st-action-tile">
                  <span className="st-action-tile-main">
                    <span className="st-action-tile-icon">{card.icon}</span>
                    <span style={{ display: 'grid', gap: '2px', minWidth: 0 }}>
                      <strong style={{ fontSize: '14.5px', fontWeight: 700, color: 'var(--st-text-strong)' }}>{card.title}</strong>
                      <span style={{ fontSize: '12.5px', color: 'var(--st-muted)' }}>{card.desc}</span>
                    </span>
                  </span>
                  <ArrowUpRight size={16} className="st-action-tile-arrow" />
                </Link>
              ))}
            </div>
          </section>

          <section className="st-split-grid" aria-label="Recent applications and My Learning">
            <article className="st-card">
              <div className="st-card-head">
                <div className="st-card-head-title">
                  <span className="st-section-icon">
                    <FileText size={15} />
                  </span>
                  <h2>Recent Applications</h2>
                </div>
                <Link to="/student/applications" className="st-section-link">
                  <span>View all</span>
                  <ArrowUpRight size={14} />
                </Link>
              </div>
              {recentApplications.length === 0 ? (
                <div className="st-empty-box">
                  <div>No applications submitted yet. Explore accredited programmes to start your first application.</div>
                  <div>
                    <Link to="/student/apply" className="st-btn-primary" style={{ padding: '8px 14px', fontSize: '13px' }}>
                      Apply Now →
                    </Link>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'grid', gap: '10px' }}>
                  {recentApplications.map((app) => (
                    <div key={app.id} className="st-list-item">
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--st-text-strong)' }}>
                          {app.courseTitle || app.programmeName}
                        </div>
                        <small style={{ color: 'var(--st-muted)', display: 'block', marginTop: '2px' }}>
                          {app.referenceId} · {app.universityName || 'Partner University'} · {formatShortDate(app.submittedAt || app.createdAt)}
                        </small>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span className={`sp-status-pill sp-status-pill--${app.status}`}>
                          {statusLabel(app.status)}
                        </span>
                        <Link to={`/student/applications?id=${encodeURIComponent(app.id)}`} className="st-btn-outline" style={{ padding: '5px 10px', fontSize: '12px' }}>
                          View Details
                        </Link>
                        {app.status === 'draft' && (
                          <Link to={`/student/apply?draft=${encodeURIComponent(app.id)}`} className="st-btn-outline" style={{ padding: '5px 10px', fontSize: '12px' }}>
                            Resume
                          </Link>
                        )}
                        {app.status === 'approved' && (
                          <Link to={`/student/payment/${app.id}`} className="st-btn-primary" style={{ padding: '5px 10px', fontSize: '12px' }}>
                            Pay Now
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </article>

            <article className="st-card">
              <div className="st-card-head">
                <div className="st-card-head-title">
                  <span className="st-section-icon">
                    <BookOpen size={15} />
                  </span>
                  <h2>My Learning ({activeCourses.length})</h2>
                </div>
                <Link to="/student/courses" className="st-section-link">
                  <span>Open</span>
                  <ArrowUpRight size={14} />
                </Link>
              </div>
              {activeCourses.length === 0 ? (
                <div className="st-empty-box">
                  <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--st-text-strong)' }}>
                    Learning Access Locked
                  </div>
                  <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--st-muted)', lineHeight: 1.55 }}>
                    No active learning entitlements yet. Programmes appear here only after admission approval, verified payment, and confirmed enrolment.
                  </p>
                  <div>
                    <Link to="/courses" className="st-btn-primary" style={{ padding: '8px 14px', fontSize: '13px' }}>
                      Explore Programmes →
                    </Link>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'grid', gap: '10px' }}>
                  {activeCourses.map((ent) => (
                    <div key={ent.id} className="st-list-item">
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--st-text-strong)' }}>{ent.courseTitle}</div>
                        <small style={{ color: 'var(--st-muted)', display: 'block', marginTop: '2px' }}>
                          {ent.universityName} · {ent.intakeLabel || 'Active Intake'}
                        </small>
                      </div>
                      <Link to="/student/courses" className="st-btn-primary" style={{ padding: '6px 12px', fontSize: '12px' }}>
                        View Course
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </article>
          </section>

          <section id="explore-programmes" style={{ display: 'grid', gap: '14px' }}>
            <div className="st-section-header">
              <div className="st-card-head-title">
                <span className="st-section-icon">
                  <GraduationCap size={15} />
                </span>
                <h2 className="st-section-title">Explore Programmes</h2>
              </div>
              <Link to="/courses" className="st-section-link">
                <span>Browse all</span>
                <ArrowUpRight size={14} />
              </Link>
            </div>
            <div className="st-explore-grid">
              {featuredCourses.map((c) => (
                <article key={c.slug || c.id} className="st-card st-explore-card">
                  <div>
                    <span className="st-pill st-pill-lavender">{c.level || c.category || 'Degree'}</span>
                    <h3 style={{ margin: '10px 0 6px', fontSize: '16px', fontWeight: 700, color: 'var(--st-text-strong)', lineHeight: 1.35 }}>
                      {c.title}
                    </h3>
                    <p style={{ margin: 0, fontSize: '13px', color: 'var(--st-muted)' }}>
                      {c.duration || 'Flexible'} · {c.mode || 'Online / Hybrid'}
                    </p>
                  </div>
                  <Link to={`/courses/${c.slug}`} className="st-btn-outline" style={{ width: '100%' }}>
                    View Programme
                  </Link>
                </article>
              ))}
            </div>
          </section>
        </>
      )}
    </StitchDashboardShell>
  );
}

function buildProfileFormState(profileUser) {
  return {
    fullName: profileUser?.fullName || '',
    phone: profileUser?.phone || '',
    dateOfBirth: profileUser?.dateOfBirth || '',
    gender: profileUser?.gender || '',
    addressLine: profileUser?.addressLine || '',
    countryCode: profileUser?.countryCode || 'IN',
    stateRegion: profileUser?.stateRegion || '',
    city: profileUser?.city || '',
    postalCode: profileUser?.postalCode || '',
    highestQualification: profileUser?.highestQualification || '',
    institution: profileUser?.institution || '',
    fieldOfStudy: profileUser?.fieldOfStudy || '',
    graduationYear: profileUser?.graduationYear || '',
    percentageOrGpa: profileUser?.percentageOrGpa || '',
    employmentStatus: profileUser?.employmentStatus || '',
    workExperienceYears: profileUser?.workExperienceYears || '',
  };
}

function validateCandidateProfileForm(form, isMobileVerified) {
  const errors = {};
  const fullName = String(form.fullName || '').trim();
  if (fullName.length < 2) {
    errors.fullName = 'Full name must be at least 2 characters.';
  }

  const phone = String(form.phone || '').trim();
  const phoneDigits = phone.replace(/\D/g, '');
  if (!isMobileVerified && phone !== '' && (phoneDigits.length < 7 || phoneDigits.length > 15)) {
    errors.phone = 'Please enter a valid mobile number (7 to 15 digits) or leave it blank.';
  }

  const dob = String(form.dateOfBirth || '').trim();
  if (dob !== '') {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
      errors.dateOfBirth = 'Date of birth must be in YYYY-MM-DD format.';
    } else {
      const parsed = new Date(`${dob}T00:00:00Z`);
      const now = new Date();
      if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== dob) {
        errors.dateOfBirth = 'Please enter a valid calendar date.';
      } else {
        const ageYears = (now.getTime() - parsed.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
        if (parsed > now || ageYears < 14 || ageYears > 100) {
          errors.dateOfBirth = 'Date of birth must correspond to an age between 14 and 100 years.';
        }
      }
    }
  }

  const postal = String(form.postalCode || '').trim();
  if (postal !== '' && !/^[A-Za-z0-9][A-Za-z0-9 -]{1,18}[A-Za-z0-9]$/.test(postal)) {
    errors.postalCode = 'Please enter a valid postal code (3 to 20 letters, digits, spaces, or hyphens).';
  }

  const gradYear = String(form.graduationYear || '').trim();
  const maxYear = new Date().getFullYear() + 6;
  if (gradYear !== '') {
    const yr = Number(gradYear);
    if (!/^\d{4}$/.test(gradYear) || yr < 1950 || yr > maxYear) {
      errors.graduationYear = `Graduation year must be a 4-digit year between 1950 and ${maxYear}.`;
    }
  }

  const exp = String(form.workExperienceYears || '').trim();
  if (exp !== '' && (Number.isNaN(Number(exp)) || Number(exp) < 0 || Number(exp) > 60)) {
    errors.workExperienceYears = 'Work experience must be a number of years between 0 and 60.';
  }

  return errors;
}

const GENDER_LABELS = {
  female: 'Female',
  male: 'Male',
  non_binary: 'Non-binary',
  prefer_not_to_say: 'Prefer not to say',
  other: 'Other',
};

const EMPLOYMENT_LABELS = {
  student: 'Student',
  employed: 'Employed',
  self_employed: 'Self-employed',
  unemployed: 'Between roles',
  other: 'Other',
};

/* ---------- 2. Student Profile & Country Selection ---------- */
export function StudentProfilePage() {
  const { user, isApiSession, setAuthenticatedUser, refresh } = usePlatform();
  const countries = listSupportedCountries();
  const [form, setForm] = useState(() => buildProfileFormState(user));
  const [isEditing, setIsEditing] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(Boolean(isApiSession));
  const [loadError, setLoadError] = useState('');
  const [reloadNonce, setReloadNonce] = useState(0);
  const [fieldErrors, setFieldErrors] = useState({});
  const [savedBanner, setSavedBanner] = useState('');
  const [errorBanner, setErrorBanner] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!isApiSession) {
      setForm(buildProfileFormState(user));
      setLoadingProfile(false);
      return undefined;
    }

    setLoadingProfile(true);
    setLoadError('');
    fetchAuthProfileApi({ optional: false })
      .then((res) => {
        if (cancelled) return;
        if (res?.user) {
          setAuthenticatedUser(res.user);
          setForm(buildProfileFormState(res.user));
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err?.message || 'Unable to load your profile details.');
      })
      .finally(() => {
        if (!cancelled) setLoadingProfile(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isApiSession, reloadNonce]);

  useEffect(() => {
    if (!isEditing) {
      setForm(buildProfileFormState(user));
    }
  }, [user, isEditing]);

  const completionSource = isEditing ? { ...user, ...form } : user;
  const completion = computeCandidateProfileCompletion(completionSource);
  const selectedCountry = getCountryConfig(form.countryCode);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleStartEdit = () => {
    setSavedBanner('');
    setErrorBanner('');
    setFieldErrors({});
    setForm(buildProfileFormState(user));
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setErrorBanner('');
    setFieldErrors({});
    setForm(buildProfileFormState(user));
    setIsEditing(false);
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (saving) return;
    setSavedBanner('');
    setErrorBanner('');

    const validationErrors = validateCandidateProfileForm(form, Boolean(user.mobileVerified));
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      setErrorBanner('Please fix the highlighted fields before saving.');
      return;
    }

    setFieldErrors({});
    setSaving(true);
    try {
      if (isApiSession) {
        const payload = { ...form };
        if (user.mobileVerified) delete payload.phone;
        const res = await updateAuthProfileApi(payload);
        if (res?.user) {
          setAuthenticatedUser(res.user);
          setForm(buildProfileFormState(res.user));
        }
      } else {
        studentService.updateProfile(user.id, form);
        refresh();
      }
      setIsEditing(false);
      setSavedBanner(
        `Profile saved. Active currency is ${selectedCountry.name} (${selectedCountry.currency} ${selectedCountry.symbol}).`
      );
    } catch (err) {
      const apiFieldErrors = err?.errors && typeof err.errors === 'object' ? err.errors : {};
      if (Object.keys(apiFieldErrors).length > 0) {
        setFieldErrors(apiFieldErrors);
      }
      setErrorBanner(err?.message || 'Unable to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const renderFieldError = (key) =>
    fieldErrors[key] ? (
      <small role="alert" style={{ color: '#dc2626', fontSize: '12px', fontWeight: 600 }}>
        {fieldErrors[key]}
      </small>
    ) : null;

  const renderReadValue = (val, fallback = 'Not provided') =>
    val && String(val).trim() !== '' ? (
      <span style={{ color: 'var(--st-text-strong, var(--sp-ink))', fontWeight: 600 }}>{val}</span>
    ) : (
      <span style={{ color: 'var(--st-muted-soft, var(--sp-muted))', fontStyle: 'italic' }}>{fallback}</span>
    );

  return (
    <IntegratedAccountLayout
      title="My Profile"
      subtitle="Manage your personal, contact, academic, and career details for university applications."
    >
      {loadError && (
        <div
          className="sp-notice-banner sp-notice-banner--err"
          role="alert"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}
        >
          <span>{loadError}</span>
          <button
            type="button"
            className="st-btn-outline"
            style={{ padding: '6px 14px', fontSize: '12.5px' }}
            onClick={() => setReloadNonce((n) => n + 1)}
          >
            Retry
          </button>
        </div>
      )}

      {errorBanner && (
        <div className="sp-notice-banner sp-notice-banner--err" role="alert">
          {errorBanner}
        </div>
      )}
      {savedBanner && (
        <div className="sp-notice-banner sp-notice-banner--ok" role="status">
          {savedBanner}
        </div>
      )}

      <div className="sp-card-box" style={{ marginBottom: '20px' }} data-testid="profile-completion-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 280px' }}>
            <strong style={{ fontSize: '15px', color: 'var(--st-text-strong, var(--sp-ink))' }}>
              Profile Completion: {completion.percent}%
            </strong>
            <div style={{ fontSize: '13px', color: 'var(--sp-muted)', marginTop: '4px' }}>
              {completion.missing.length > 0
                ? `${completion.completed} of ${completion.total} core fields completed. Remaining: ${completion.missing.join(', ')}`
                : 'All core profile fields are complete and ready for university applications.'}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <div style={{ width: '220px' }}>
              <div className="sp-progress-bar">
                <span style={{ width: `${completion.percent}%` }} />
              </div>
            </div>
            {!loadingProfile && !isEditing && (
              <button
                type="button"
                className="sp-p-btn sp-p-btn--primary"
                onClick={handleStartEdit}
              >
                Edit Profile
              </button>
            )}
          </div>
        </div>
      </div>

      {loadingProfile ? (
        <div className="sp-card-box" aria-busy="true" aria-label="Loading profile" style={{ display: 'grid', gap: '14px' }}>
          <div className="st-skeleton" style={{ height: '22px', width: '220px', borderRadius: '6px' }} />
          <div className="sp-grid-2">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div key={idx} className="st-skeleton" style={{ height: '48px', borderRadius: '8px' }} />
            ))}
          </div>
        </div>
      ) : !isEditing ? (
        <div className="sp-card-box" style={{ display: 'grid', gap: '22px' }}>
          <section style={{ display: 'grid', gap: '12px' }}>
            <h2 className="sp-h3" style={{ margin: 0, borderBottom: '1px solid rgba(139, 92, 246, 0.22)', paddingBottom: '8px' }}>
              Personal Information
            </h2>
            <div className="sp-grid-2">
              <div>
                <div style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>Full Name</div>
                <div style={{ marginTop: '2px' }}>{renderReadValue(user.fullName)}</div>
              </div>
              <div>
                <div style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>Email Address</div>
                <div style={{ marginTop: '2px', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  {renderReadValue(user.email)}
                  <span className={`sp-portal-badge ${user.emailVerified ? 'sp-badge-success' : 'sp-badge-warning'}`}>
                    {user.emailVerified ? 'Verified' : 'Unverified'}
                  </span>
                </div>
              </div>
              <div>
                <div style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>Date of Birth</div>
                <div style={{ marginTop: '2px' }}>{renderReadValue(user.dateOfBirth)}</div>
              </div>
              <div>
                <div style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>Gender (Optional)</div>
                <div style={{ marginTop: '2px' }}>{renderReadValue(GENDER_LABELS[user.gender] || user.gender)}</div>
              </div>
              <div>
                <div style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>Mobile Number (Optional)</div>
                <div style={{ marginTop: '2px' }}>
                  {renderReadValue(user.mobileVerified ? (user.normalizedPhone || user.phone) : user.phone)}
                </div>
              </div>
            </div>
          </section>

          <section style={{ display: 'grid', gap: '12px' }}>
            <h2 className="sp-h3" style={{ margin: 0, borderBottom: '1px solid rgba(139, 92, 246, 0.22)', paddingBottom: '8px' }}>
              Contact Information
            </h2>
            <div className="sp-grid-2">
              <div>
                <div style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>Street Address</div>
                <div style={{ marginTop: '2px' }}>{renderReadValue(user.addressLine)}</div>
              </div>
              <div>
                <div style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>City</div>
                <div style={{ marginTop: '2px' }}>{renderReadValue(user.city)}</div>
              </div>
              <div>
                <div style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>State / Province</div>
                <div style={{ marginTop: '2px' }}>{renderReadValue(user.stateRegion)}</div>
              </div>
              <div>
                <div style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>Country &amp; Tuition Currency</div>
                <div style={{ marginTop: '2px' }}>
                  {renderReadValue(`${selectedCountry.name} — ${selectedCountry.currency} (${selectedCountry.symbol})`)}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>Postal / ZIP Code</div>
                <div style={{ marginTop: '2px' }}>{renderReadValue(user.postalCode)}</div>
              </div>
            </div>
          </section>

          <section style={{ display: 'grid', gap: '12px' }}>
            <h2 className="sp-h3" style={{ margin: 0, borderBottom: '1px solid rgba(139, 92, 246, 0.22)', paddingBottom: '8px' }}>
              Academic Background
            </h2>
            <div className="sp-grid-2">
              <div>
                <div style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>Highest Qualification</div>
                <div style={{ marginTop: '2px' }}>{renderReadValue(user.highestQualification)}</div>
              </div>
              <div>
                <div style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>University / Institution</div>
                <div style={{ marginTop: '2px' }}>{renderReadValue(user.institution)}</div>
              </div>
              <div>
                <div style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>Graduation Year</div>
                <div style={{ marginTop: '2px' }}>{renderReadValue(user.graduationYear)}</div>
              </div>
              <div>
                <div style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>Field of Study (Optional)</div>
                <div style={{ marginTop: '2px' }}>{renderReadValue(user.fieldOfStudy)}</div>
              </div>
              <div>
                <div style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>Score / GPA (Optional)</div>
                <div style={{ marginTop: '2px' }}>{renderReadValue(user.percentageOrGpa)}</div>
              </div>
            </div>
          </section>

          <section style={{ display: 'grid', gap: '12px' }}>
            <h2 className="sp-h3" style={{ margin: 0, borderBottom: '1px solid rgba(139, 92, 246, 0.22)', paddingBottom: '8px' }}>
              Career Information
            </h2>
            <div className="sp-grid-2">
              <div>
                <div style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>Employment Status (Optional)</div>
                <div style={{ marginTop: '2px' }}>
                  {renderReadValue(EMPLOYMENT_LABELS[user.employmentStatus] || user.employmentStatus)}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>Work Experience (Years, Optional)</div>
                <div style={{ marginTop: '2px' }}>{renderReadValue(user.workExperienceYears)}</div>
              </div>
            </div>
          </section>
        </div>
      ) : (
        <form onSubmit={handleSave} className="sp-card-box" style={{ display: 'grid', gap: '16px' }} noValidate>
          <h2 className="sp-h3">Personal Information</h2>
          <div className="sp-grid-2">
            <div className="sp-field">
              <label htmlFor="prof-name">Full Name <span style={{ color: '#dc2626' }}>*</span></label>
              <input
                id="prof-name"
                required
                aria-invalid={Boolean(fieldErrors.fullName)}
                value={form.fullName}
                onChange={(e) => updateField('fullName', e.target.value)}
              />
              {renderFieldError('fullName')}
            </div>
            <div className="sp-field">
              <label htmlFor="prof-email">
                Email Address{' '}
                <span className={`sp-portal-badge ${user.emailVerified ? 'sp-badge-success' : 'sp-badge-warning'}`} style={{ marginLeft: '6px' }}>
                  {user.emailVerified ? 'Verified' : 'Unverified'}
                </span>
              </label>
              <input
                id="prof-email"
                value={user.email || ''}
                disabled
                readOnly
                style={{ opacity: 0.78, cursor: 'not-allowed' }}
              />
              <small style={{ color: 'var(--sp-muted)', fontSize: '12px' }}>
                To change or verify your email, use <Link to="/student/settings">Account Settings</Link>.
              </small>
            </div>
            <div className="sp-field">
              <label htmlFor="prof-dob">Date of Birth <span style={{ color: '#dc2626' }}>*</span></label>
              <input
                id="prof-dob"
                type="date"
                aria-invalid={Boolean(fieldErrors.dateOfBirth)}
                value={form.dateOfBirth || ''}
                onChange={(e) => updateField('dateOfBirth', e.target.value)}
              />
              {renderFieldError('dateOfBirth')}
            </div>
            <div className="sp-field">
              <label htmlFor="prof-gender">Gender (Optional)</label>
              <select
                id="prof-gender"
                aria-invalid={Boolean(fieldErrors.gender)}
                value={form.gender || ''}
                onChange={(e) => updateField('gender', e.target.value)}
              >
                <option value="">Prefer not to specify</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
                <option value="non_binary">Non-binary</option>
                <option value="prefer_not_to_say">Prefer not to say</option>
                <option value="other">Other</option>
              </select>
              {renderFieldError('gender')}
            </div>
            <div className="sp-field">
              <label htmlFor="prof-phone">
                Mobile Number <span style={{ color: 'var(--sp-muted)', fontWeight: 500 }}>(Optional)</span>
              </label>
              <input
                id="prof-phone"
                aria-invalid={Boolean(fieldErrors.phone)}
                value={user.mobileVerified ? (user.normalizedPhone || user.phone || '') : form.phone}
                disabled={Boolean(user.mobileVerified)}
                readOnly={Boolean(user.mobileVerified)}
                style={user.mobileVerified ? { opacity: 0.78, cursor: 'not-allowed' } : undefined}
                onChange={(e) => updateField('phone', e.target.value)}
                placeholder="Optional contact number"
              />
              {renderFieldError('phone')}
            </div>
          </div>

          <h2 className="sp-h3" style={{ marginTop: '10px' }}>Contact Information</h2>
          <div className="sp-grid-2">
            <div className="sp-field" style={{ gridColumn: '1 / -1' }}>
              <label htmlFor="prof-address">Street Address <span style={{ color: '#dc2626' }}>*</span></label>
              <input
                id="prof-address"
                aria-invalid={Boolean(fieldErrors.addressLine)}
                value={form.addressLine}
                onChange={(e) => updateField('addressLine', e.target.value)}
                placeholder="House / Flat No., Street, Locality"
              />
              {renderFieldError('addressLine')}
            </div>
            <div className="sp-field">
              <label htmlFor="prof-city">City <span style={{ color: '#dc2626' }}>*</span></label>
              <input
                id="prof-city"
                aria-invalid={Boolean(fieldErrors.city)}
                value={form.city}
                onChange={(e) => updateField('city', e.target.value)}
              />
              {renderFieldError('city')}
            </div>
            <div className="sp-field">
              <label htmlFor="prof-state">State / Province <span style={{ color: '#dc2626' }}>*</span></label>
              <input
                id="prof-state"
                aria-invalid={Boolean(fieldErrors.stateRegion)}
                value={form.stateRegion}
                onChange={(e) => updateField('stateRegion', e.target.value)}
              />
              {renderFieldError('stateRegion')}
            </div>
            <div className="sp-field">
              <label htmlFor="prof-country">Country (Determines Tuition Currency) <span style={{ color: '#dc2626' }}>*</span></label>
              <select
                id="prof-country"
                aria-invalid={Boolean(fieldErrors.countryCode)}
                value={form.countryCode}
                onChange={(e) => updateField('countryCode', e.target.value)}
              >
                {countries.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name} — {c.currency} ({c.symbol})
                  </option>
                ))}
              </select>
              {renderFieldError('countryCode')}
            </div>
            <div className="sp-field">
              <label htmlFor="prof-postal">Postal / ZIP Code <span style={{ color: '#dc2626' }}>*</span></label>
              <input
                id="prof-postal"
                aria-invalid={Boolean(fieldErrors.postalCode)}
                value={form.postalCode}
                onChange={(e) => updateField('postalCode', e.target.value)}
              />
              {renderFieldError('postalCode')}
            </div>
          </div>

          <h2 className="sp-h3" style={{ marginTop: '10px' }}>Academic Background</h2>
          <div className="sp-grid-2">
            <div className="sp-field">
              <label htmlFor="prof-qual">Highest Qualification <span style={{ color: '#dc2626' }}>*</span></label>
              <input
                id="prof-qual"
                aria-invalid={Boolean(fieldErrors.highestQualification)}
                value={form.highestQualification}
                onChange={(e) => updateField('highestQualification', e.target.value)}
              />
              {renderFieldError('highestQualification')}
            </div>
            <div className="sp-field">
              <label htmlFor="prof-inst">University / Institution <span style={{ color: '#dc2626' }}>*</span></label>
              <input
                id="prof-inst"
                aria-invalid={Boolean(fieldErrors.institution)}
                value={form.institution}
                onChange={(e) => updateField('institution', e.target.value)}
              />
              {renderFieldError('institution')}
            </div>
            <div className="sp-field">
              <label htmlFor="prof-year">Graduation Year <span style={{ color: '#dc2626' }}>*</span></label>
              <input
                id="prof-year"
                aria-invalid={Boolean(fieldErrors.graduationYear)}
                value={form.graduationYear}
                onChange={(e) => updateField('graduationYear', e.target.value)}
                placeholder="e.g. 2022"
              />
              {renderFieldError('graduationYear')}
            </div>
            <div className="sp-field">
              <label htmlFor="prof-field">Field of Study (Optional)</label>
              <input
                id="prof-field"
                aria-invalid={Boolean(fieldErrors.fieldOfStudy)}
                value={form.fieldOfStudy}
                onChange={(e) => updateField('fieldOfStudy', e.target.value)}
              />
              {renderFieldError('fieldOfStudy')}
            </div>
            <div className="sp-field">
              <label htmlFor="prof-score">Score / GPA (Optional)</label>
              <input
                id="prof-score"
                aria-invalid={Boolean(fieldErrors.percentageOrGpa)}
                value={form.percentageOrGpa}
                onChange={(e) => updateField('percentageOrGpa', e.target.value)}
              />
              {renderFieldError('percentageOrGpa')}
            </div>
          </div>

          <h2 className="sp-h3" style={{ marginTop: '10px' }}>Career Information</h2>
          <div className="sp-grid-2">
            <div className="sp-field">
              <label htmlFor="prof-emp">Employment Status (Optional)</label>
              <select
                id="prof-emp"
                aria-invalid={Boolean(fieldErrors.employmentStatus)}
                value={form.employmentStatus || ''}
                onChange={(e) => updateField('employmentStatus', e.target.value)}
              >
                <option value="">Select status</option>
                <option value="student">Student</option>
                <option value="employed">Employed</option>
                <option value="self_employed">Self-employed</option>
                <option value="unemployed">Between roles</option>
                <option value="other">Other</option>
              </select>
              {renderFieldError('employmentStatus')}
            </div>
            <div className="sp-field">
              <label htmlFor="prof-exp">Work Experience (Years, Optional)</label>
              <input
                id="prof-exp"
                aria-invalid={Boolean(fieldErrors.workExperienceYears)}
                value={form.workExperienceYears}
                onChange={(e) => updateField('workExperienceYears', e.target.value)}
                placeholder="e.g. 3"
              />
              {renderFieldError('workExperienceYears')}
            </div>
          </div>

          <div className="sp-btn-row" style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button type="submit" className="sp-p-btn sp-p-btn--primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
            <button
              type="button"
              className="sp-p-btn sp-p-btn--outline"
              disabled={saving}
              onClick={handleCancelEdit}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </IntegratedAccountLayout>
  );
}

export function StudentAccountSettingsPage() {
  return (
    <IntegratedAccountLayout
      title="Account Settings & Security"
      subtitle="Verify your email or mobile number, change your password, and manage active sign-in sessions."
    >
      <AccountSecuritySection />
    </IntegratedAccountLayout>
  );
}

/* ---------- 3. Complete 6-Step Admission Workflow ---------- */
export function AdmissionApplicationPage() {
  const { user, isApiSession, refreshBackendState, refresh } = usePlatform();
  const [searchParams, setSearchParams] = useSearchParams();
  const { courses } = usePublishedCourses();
  const draftParam = searchParams.get('draft') || '';
  const courseParam = searchParams.get('course') || '';

  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogUniversities, setCatalogUniversities] = useState([]);
  const [catalogOfferings, setCatalogOfferings] = useState([]);
  const [catalogError, setCatalogError] = useState('');

  const [draftId, setDraftId] = useState('');
  const [isLegacyDraftWithoutOffering, setIsLegacyDraftWithoutOffering] = useState(false);
  const [legacyDraftCourseHint, setLegacyDraftCourseHint] = useState('');
  const [step, setStep] = useState(1);
  const [selectedUniversityId, setSelectedUniversityId] = useState('');
  const [selectedOfferingId, setSelectedOfferingId] = useState('');
  const [courseSlug, setCourseSlug] = useState('');

  useEffect(() => {
    let cancelled = false;
    setCatalogLoading(true);
    fetchPublicOfferingsCatalogApi()
      .then((res) => {
        if (cancelled) return;
        setCatalogUniversities(res.universities || []);
        setCatalogOfferings(res.offerings || []);
      })
      .catch((err) => {
        if (!cancelled) {
          setCatalogError(err?.message || 'Unable to load available universities and programme offerings.');
        }
      })
      .finally(() => {
        if (!cancelled) setCatalogLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (draftParam && isApiSession) {
      fetchApplicationsApi()
        .then((apps) => {
          if (cancelled) return;
          const foundDraft = apps.find((a) => a.id === draftParam && a.status === 'draft');
          if (foundDraft) {
            setDraftId(foundDraft.id);
            setCourseSlug(foundDraft.courseSlug || '');
            setSelectedUniversityId(foundDraft.universityId || '');
            setSelectedOfferingId(foundDraft.offeringId || '');
            if (!foundDraft.offeringId) {
              setIsLegacyDraftWithoutOffering(true);
              setLegacyDraftCourseHint(foundDraft.courseTitle || foundDraft.courseSlug || '');
            } else {
              setIsLegacyDraftWithoutOffering(false);
            }
            setStep(foundDraft.currentStep || 1);
            if (foundDraft.personal) setPersonal(foundDraft.personal);
            if (foundDraft.academic) setAcademic(foundDraft.academic);
            if (foundDraft.contact) setContact(foundDraft.contact);
            if (foundDraft.documents) setDocuments(foundDraft.documents);
            setDeclarationAccepted(Boolean(foundDraft.declarationAccepted));
          }
        })
        .catch(() => {});
      return () => {
        cancelled = true;
      };
    }
    return undefined;
  }, [draftParam, user?.id, isApiSession]);
  const [personal, setPersonal] = useState({
    fullName: user?.fullName || '',
    dateOfBirth: user?.dateOfBirth || '',
    nationality: user?.nationality || (user?.countryCode ? getCountryConfig(user.countryCode).name : ''),
  });
  const [academic, setAcademic] = useState({
    highestQualification: user?.highestQualification || '',
    institution: user?.institution || '',
    graduationYear: user?.graduationYear || '',
    score: user?.percentageOrGpa || '',
    experienceYears: user?.workExperienceYears || '',
  });
  const [contact, setContact] = useState({
    email: user?.email || '',
    phone: user?.phone || '',
    addressLine: user?.addressLine || '',
    city: user?.city || '',
    postalCode: user?.postalCode || '',
    countryCode: user?.countryCode || '',
  });

  useEffect(() => {
    if (!draftParam && courseParam && catalogOfferings.length > 0 && !selectedOfferingId) {
      const matched =
        catalogOfferings.find((o) => o.courseSlug === courseParam && o.isAcceptingApplications) ||
        catalogOfferings.find((o) => o.courseSlug === courseParam);
      if (matched) {
        setSelectedUniversityId(matched.universityId);
        setSelectedOfferingId(matched.id);
        setCourseSlug(matched.courseSlug);
      }
    }
  }, [draftParam, courseParam, catalogOfferings, selectedOfferingId]);
  const [documents, setDocuments] = useState([]);
  const [docCategory, setDocCategory] = useState('academic');
  const [docTypeLabel, setDocTypeLabel] = useState('');
  const [docFile, setDocFile] = useState(null);
  const [replacesDocId, setReplacesDocId] = useState('');
  const [docUploading, setDocUploading] = useState(false);
  const [docNotice, setDocNotice] = useState('');
  const [declarationAccepted, setDeclarationAccepted] = useState(false);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [draftNotice, setDraftNotice] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedApp, setSubmittedApp] = useState(null);

  const offeringsForSelectedUniversity = catalogOfferings.filter(
    (o) => o.universityId === selectedUniversityId
  );
  const selectedOffering =
    offeringsForSelectedUniversity.find((o) => o.id === selectedOfferingId) || null;
  const selectedCourse =
    courses.find((c) => c.slug === (selectedOffering?.courseSlug || courseSlug)) || null;
  const courseParamHint =
    courseParam ? courses.find((c) => c.slug === courseParam) : null;

  const validateCurrentStep = () => {
    setError('');
    if (step === 1) {
      if (!selectedUniversityId) {
        setError('Please explicitly select an institution (university or college).');
        return false;
      }
      if (!selectedOfferingId || !selectedOffering) {
        setError('Please explicitly select a specific programme offering for the chosen university.');
        return false;
      }
      if (!selectedOffering.isAcceptingApplications) {
        setError(
          `The selected offering (${selectedOffering.offeringCode}) is not currently accepting applications: ${selectedOffering.availabilityNote}.`
        );
        return false;
      }
    }
    if (step === 2 && (!personal.fullName.trim() || !personal.dateOfBirth)) {
      setError('Enter your full name and date of birth.');
      return false;
    }
    if (
      step === 3 &&
      (!academic.highestQualification.trim() || !academic.institution.trim() || !academic.score.trim())
    ) {
      setError('Enter your qualification, institution, and percentage/GPA.');
      return false;
    }
    if (step === 4 && (!contact.email.trim() || !contact.phone.trim() || !contact.city.trim())) {
      setError('Enter email, phone, and city.');
      return false;
    }
    if (step === 5) {
      if (isApiSession) {
        if (!documents.some((d) => d.hasStoredFile)) {
          setError('Please upload at least one PDF, JPG, or PNG document to continue.');
          return false;
        }
      } else if (documents.length === 0) {
        setError('Upload at least one sample qualification or ID document.');
        return false;
      }
    }
    return true;
  };

  const handleSampleFileAdd = (docType, fileObj = null) => {
    const doc = documentsService.buildSampleDocument(docType, fileObj);
    setDocuments((prev) => [...prev, doc]);
    setPreviewDoc(doc);
    setError('');
  };

  const handleRealDocumentUpload = async (e) => {
    e.preventDefault();
    if (!docFile || docUploading) return;
    if (!selectedUniversityId || !selectedOfferingId || !selectedOffering) {
      setError('Please select a university and programme offering in Step 1 before uploading documents.');
      return;
    }
    setError('');
    setDocNotice('');
    setDocUploading(true);
    try {
      let activeDraftId = draftId;
      if (!activeDraftId) {
        const targetSlug = selectedOffering?.courseSlug || courseSlug;
        const saved = await saveApplicationDraftApi({
          universityId: selectedUniversityId,
          offeringId: selectedOfferingId,
          intakeLabel: selectedOffering?.intakeLabel || undefined,
          courseSlug: targetSlug,
          currentStep: step,
          personal,
          academic,
          contact,
          documents: documents.filter((d) => !d.hasStoredFile),
          declarationAccepted,
        });
        activeDraftId = saved.id;
        setDraftId(saved.id);
        setSearchParams(
          (prev) => {
            const next = new URLSearchParams(prev);
            next.set('draft', saved.id);
            return next;
          },
          { replace: true }
        );
        setDraftNotice(`Draft ${saved.referenceId} created to store your uploaded documents.`);
      }
      await uploadApplicationDocumentApi({
        applicationId: activeDraftId,
        category: docCategory,
        docType: docTypeLabel.trim(),
        file: docFile,
        replacesDocumentId: replacesDocId,
      });
      const res = await fetchApplicationDocumentsApi(activeDraftId);
      setDocuments(Array.isArray(res?.documents) ? res.documents : []);
      setDocNotice(
        replacesDocId
          ? 'Replacement document uploaded securely (previous version preserved).'
          : 'Document uploaded securely to your application.'
      );
      setDocFile(null);
      setDocTypeLabel('');
      setReplacesDocId('');
      e.target?.reset?.();
      refresh();
    } catch (err) {
      setError(err?.message || 'Unable to upload document. Please check file type (PDF/JPG/PNG) and size (max 5 MB).');
    } finally {
      setDocUploading(false);
    }
  };

  const handleSaveDraft = async () => {
    if (submitting) return;
    setError('');
    if (!isLegacyDraftWithoutOffering && (!selectedUniversityId || !selectedOfferingId || !selectedOffering)) {
      setError('Please select an active university and programme offering before saving a draft.');
      return;
    }
    setSubmitting(true);
    try {
      const targetSlug = selectedOffering?.courseSlug || courseSlug;
      const saved = isApiSession
        ? await saveApplicationDraftApi({
            draftId: draftId || undefined,
            universityId: selectedUniversityId || undefined,
            offeringId: selectedOfferingId || undefined,
            intakeLabel: selectedOffering?.intakeLabel || undefined,
            courseSlug: targetSlug,
            currentStep: step,
            personal,
            academic,
            contact,
            documents,
            declarationAccepted,
          })
        : admissionsService.saveDraftApplication({
            draftId: draftId || undefined,
            studentId: user.id,
            courseSlug: targetSlug,
            currentStep: step,
            personal,
            academic,
            contact,
            documents,
            declarationAccepted,
          });
      setDraftId(saved.id);
      if (isApiSession) {
        setSearchParams(
          (prev) => {
            const next = new URLSearchParams(prev);
            next.set('draft', saved.id);
            return next;
          },
          { replace: true }
        );
      }
      if (saved.offeringId) {
        setIsLegacyDraftWithoutOffering(false);
      }
      refresh();
      setDraftNotice(
        `Draft ${saved.referenceId} saved at Step ${step}. You can close and resume anytime under My Applications.`
      );
    } catch (err) {
      setError(err?.message || 'Unable to save draft.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async () => {
    if (submitting) return;
    setError('');
    if (!selectedUniversityId || !selectedOfferingId || !selectedOffering) {
      setError('Please select a university and an open programme offering before submitting.');
      return;
    }
    if (!selectedOffering.isAcceptingApplications) {
      setError(
        `Cannot submit: ${selectedOffering.offeringCode} is unavailable (${selectedOffering.availabilityNote}).`
      );
      return;
    }
    if (!declarationAccepted) {
      setError('Please confirm the Applicant Declaration before final submission.');
      return;
    }
    setSubmitting(true);
    try {
      const targetSlug = selectedOffering.courseSlug || courseSlug;
      const record = isApiSession
        ? await submitApplicationApi({
            draftId: draftId || undefined,
            universityId: selectedUniversityId,
            offeringId: selectedOfferingId,
            intakeLabel: selectedOffering.intakeLabel,
            courseSlug: targetSlug,
            personal,
            academic,
            contact,
            documents,
            declarationAccepted,
          })
        : admissionsService.submitApplication({
            draftId: draftId || undefined,
            studentId: user.id,
            courseSlug: targetSlug,
            personal,
            academic,
            contact,
            documents,
            declarationAccepted,
          });
      if (isApiSession) {
        await refreshBackendState();
      } else {
        refresh();
      }
      setDraftId('');
      setDraftNotice('');
      setIsLegacyDraftWithoutOffering(false);
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete('draft');
          return next;
        },
        { replace: true }
      );
      setSubmittedApp(record);
    } catch (err) {
      setError(err?.message || 'Unable to submit application.');
    } finally {
      setSubmitting(false);
    }
  };

  const STEPS = [
    '1. University & Offering',
    '2. Personal',
    '3. Academic',
    '4. Contact & Address',
    '5. Documents',
    '6. Review & Declaration',
  ];

  return (
    <IntegratedAccountLayout
      title="Admission Application"
      subtitle="Select your target university and programme offering, complete your profile, and attach supporting documents."
    >
      {submittedApp ? (
        <section className="sp-card-box">
          <span className="sp-status-pill sp-status-pill--submitted">Submitted</span>
          <h2 className="sp-h2" style={{ marginTop: '12px' }}>
            Application Reference: {submittedApp.referenceId}
          </h2>
          <p style={{ color: 'var(--sp-muted)', lineHeight: 1.6 }}>
            Your application for <strong>{submittedApp.courseTitle}</strong> at{' '}
            <strong>{submittedApp.universityName || 'Selected University'}</strong>
            {submittedApp.intakeLabel ? ` (${submittedApp.intakeLabel} · ${submittedApp.offeringCode})` : ''}{' '}
            has been recorded for university admissions review.
          </p>
          <div className="sp-btn-row">
            <Link to="/student/applications" className="sp-p-btn sp-p-btn--primary">
              View Application Tracking →
            </Link>
            <button
              type="button"
              className="sp-p-btn sp-p-btn--outline"
              onClick={() => {
                setSubmittedApp(null);
                setSelectedUniversityId('');
                setSelectedOfferingId('');
                setCourseSlug('');
                setStep(1);
                setDocuments([]);
                setDeclarationAccepted(false);
              }}
            >
              Apply for Another Programme
            </button>
          </div>
        </section>
      ) : (
        <section className="sp-card-box">
          <div className="sp-tabs" role="list" aria-label="Application steps">
            {STEPS.map((label, idx) => (
              <span
                key={label}
                className={`sp-tab-btn${step === idx + 1 ? ' is-active' : ''}`}
                style={{ cursor: 'default' }}
              >
                {label}
              </span>
            ))}
          </div>

          {catalogError && (
            <div className="sp-notice-banner sp-notice-banner--err" role="alert">
              {catalogError}
            </div>
          )}
          {isLegacyDraftWithoutOffering && (
            <div className="sp-notice-banner" role="status">
              <strong>Legacy Draft Notice:</strong> Your saved draft{' '}
              {legacyDraftCourseHint ? `(${legacyDraftCourseHint}) ` : ''}does not have an explicit
              university programme offering assigned yet. Please choose an institution and offering in
              Step 1 before submitting.
            </div>
          )}
          {error && (
            <div className="sp-notice-banner sp-notice-banner--err" role="alert">
              {error}
            </div>
          )}
          {draftNotice && (
            <div className="sp-notice-banner sp-notice-banner--ok" role="status">
              {draftNotice}
            </div>
          )}

          {step === 1 && (
            <div style={{ display: 'grid', gap: '16px' }}>
              {courseParam && !courseParamHint && (
                <div className="sp-notice-banner sp-notice-banner--err" role="alert">
                  The requested programme ({courseParam}) could not be found in the published
                  catalogue. Please select an available institution and offering below.
                </div>
              )}
              {courseParamHint && (
                <div style={{ padding: '12px 14px', borderRadius: '10px', border: '1px solid var(--sp-border)', fontSize: '13.5px', background: 'var(--sp-bg)' }}>
                  <strong>Requested Programme:</strong> {courseParamHint.title} (
                  {courseParamHint.degree || courseParamHint.level} · {courseParamHint.months} Months ·{' '}
                  {courseParamHint.university}). Please select the university and offering below.
                </div>
              )}

              <div className="sp-field">
                <label htmlFor="app-university">1. Select University / College *</label>
                {catalogLoading ? (
                  <p style={{ margin: 0, color: 'var(--sp-muted)' }}>Loading active partner institutions...</p>
                ) : (
                  <select
                    id="app-university"
                    value={selectedUniversityId}
                    onChange={(e) => {
                      setSelectedUniversityId(e.target.value);
                      setSelectedOfferingId('');
                      setCourseSlug('');
                      setError('');
                    }}
                  >
                    <option value="">-- Select a University or College --</option>
                    {catalogUniversities.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.country}) · {u.activeOfferingCount} active offering(s)
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {selectedUniversityId && (
                <div style={{ display: 'grid', gap: '10px' }}>
                  <div style={{ fontWeight: 700, fontSize: '14px' }}>
                    2. Select Programme Offering ({offeringsForSelectedUniversity.length} available) *
                  </div>
                  {offeringsForSelectedUniversity.length === 0 ? (
                    <p style={{ margin: 0, color: 'var(--sp-muted)', fontSize: '14px' }}>
                      No active programme offerings are currently available for this institution.
                    </p>
                  ) : (
                    <div className="sp-grid-2">
                      {offeringsForSelectedUniversity.map((off) => {
                        const isSelected = selectedOfferingId === off.id;
                        return (
                          <label
                            key={off.id}
                            htmlFor={`offering-${off.id}`}
                            style={{
                              padding: '14px',
                              borderRadius: '14px',
                              border: isSelected
                                ? '2px solid var(--sp-accent)'
                                : '1.5px solid var(--sp-border)',
                              background: isSelected ? 'var(--sp-chip)' : 'var(--sp-surface)',
                              cursor: off.isAcceptingApplications ? 'pointer' : 'not-allowed',
                              opacity: off.isAcceptingApplications ? 1 : 0.72,
                              display: 'grid',
                              gap: '6px',
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                              <span style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, fontSize: '14px' }}>
                                <input
                                  id={`offering-${off.id}`}
                                  type="radio"
                                  name="selectedOfferingId"
                                  value={off.id}
                                  checked={isSelected}
                                  disabled={!off.isAcceptingApplications}
                                  onChange={() => {
                                    setSelectedOfferingId(off.id);
                                    setCourseSlug(off.courseSlug);
                                    setError('');
                                  }}
                                  style={{ width: 'auto', margin: 0 }}
                                />
                                {off.courseTitle}
                              </span>
                              <span
                                className={`sp-status-pill sp-status-pill--${
                                  off.isAcceptingApplications ? 'approved' : 'rejected'
                                }`}
                              >
                                {off.isAcceptingApplications ? 'Open' : 'Closed'}
                              </span>
                            </div>
                            <div style={{ fontSize: '13px', color: 'var(--sp-muted)' }}>
                              <strong>Programme:</strong> {off.programmeName}
                            </div>
                            <div style={{ fontSize: '13px', color: 'var(--sp-muted)' }}>
                              <strong>Offering Code:</strong> {off.offeringCode} · <strong>Intake:</strong> {off.intakeLabel}
                            </div>
                            <div style={{ fontSize: '13px', color: 'var(--sp-muted)' }}>
                              <strong>Delivery Mode:</strong> {off.studyMode} · <strong>Duration:</strong> {off.durationMonths} months
                            </div>
                            <div style={{ fontSize: '12.5px', color: off.isAcceptingApplications ? 'var(--sp-accent)' : '#b91c1c', fontWeight: 700 }}>
                              {off.availabilityNote}
                              {off.applicationDeadline ? ` · Deadline: ${off.applicationDeadline}` : ''}
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="sp-grid-2">
              <div className="sp-field">
                <label htmlFor="app-fname">Full Name</label>
                <input
                  id="app-fname"
                  value={personal.fullName}
                  onChange={(e) => setPersonal((p) => ({ ...p, fullName: e.target.value }))}
                />
              </div>
              <div className="sp-field">
                <label htmlFor="app-dob">Date of Birth</label>
                <input
                  id="app-dob"
                  type="date"
                  value={personal.dateOfBirth}
                  onChange={(e) => setPersonal((p) => ({ ...p, dateOfBirth: e.target.value }))}
                />
              </div>
              <div className="sp-field">
                <label htmlFor="app-nat">Nationality</label>
                <input
                  id="app-nat"
                  value={personal.nationality}
                  onChange={(e) => setPersonal((p) => ({ ...p, nationality: e.target.value }))}
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="sp-grid-2">
              <div className="sp-field">
                <label htmlFor="app-qual">Highest Qualification</label>
                <input
                  id="app-qual"
                  placeholder="e.g. Bachelor of Engineering"
                  value={academic.highestQualification}
                  onChange={(e) =>
                    setAcademic((p) => ({ ...p, highestQualification: e.target.value }))
                  }
                />
              </div>
              <div className="sp-field">
                <label htmlFor="app-inst">Institution</label>
                <input
                  id="app-inst"
                  placeholder="e.g. Pune University"
                  value={academic.institution}
                  onChange={(e) => setAcademic((p) => ({ ...p, institution: e.target.value }))}
                />
              </div>
              <div className="sp-field">
                <label htmlFor="app-gyear">Graduation Year</label>
                <input
                  id="app-gyear"
                  value={academic.graduationYear}
                  onChange={(e) => setAcademic((p) => ({ ...p, graduationYear: e.target.value }))}
                />
              </div>
              <div className="sp-field">
                <label htmlFor="app-score">Aggregate Percentage / GPA</label>
                <input
                  id="app-score"
                  placeholder="e.g. 76% or 3.5 GPA"
                  value={academic.score}
                  onChange={(e) => setAcademic((p) => ({ ...p, score: e.target.value }))}
                />
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="sp-grid-2">
              <div className="sp-field">
                <label htmlFor="app-email">Contact Email</label>
                <input
                  id="app-email"
                  type="email"
                  value={contact.email}
                  onChange={(e) => setContact((p) => ({ ...p, email: e.target.value }))}
                />
              </div>
              <div className="sp-field">
                <label htmlFor="app-phone">Mobile Phone</label>
                <input
                  id="app-phone"
                  value={contact.phone}
                  onChange={(e) => setContact((p) => ({ ...p, phone: e.target.value }))}
                />
              </div>
              <div className="sp-field">
                <label htmlFor="app-address">Street Address</label>
                <input
                  id="app-address"
                  value={contact.addressLine || ''}
                  onChange={(e) => setContact((p) => ({ ...p, addressLine: e.target.value }))}
                  placeholder="House / Street / Locality"
                />
              </div>
              <div className="sp-field">
                <label htmlFor="app-city">City</label>
                <input
                  id="app-city"
                  value={contact.city}
                  onChange={(e) => setContact((p) => ({ ...p, city: e.target.value }))}
                />
              </div>
              <div className="sp-field">
                <label htmlFor="app-postal">Postal / ZIP Code</label>
                <input
                  id="app-postal"
                  value={contact.postalCode || ''}
                  onChange={(e) => setContact((p) => ({ ...p, postalCode: e.target.value }))}
                />
              </div>
              <div className="sp-field">
                <label htmlFor="app-country">Country</label>
                <select
                  id="app-country"
                  value={contact.countryCode}
                  onChange={(e) => setContact((p) => ({ ...p, countryCode: e.target.value }))}
                >
                  {listSupportedCountries().map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name} ({c.currency})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {step === 5 && (
            <div style={{ display: 'grid', gap: '16px' }}>
              {isApiSession ? (
                <>
                  <p style={{ color: 'var(--sp-muted)', fontSize: '14px', margin: 0 }}>
                    Upload your required identity and academic documents (PDF, JPG, or PNG, max 5 MB).
                    Files are stored securely on the server with version history.
                  </p>
                  {docNotice && (
                    <div className="sp-notice-banner sp-notice-banner--ok" role="status">
                      {docNotice}
                    </div>
                  )}
                  <form
                    onSubmit={handleRealDocumentUpload}
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '12px',
                      alignItems: 'flex-end',
                      padding: '14px',
                      borderRadius: '12px',
                      border: '1px solid var(--sp-border)',
                      background: 'var(--sp-bg)',
                    }}
                  >
                    <div className="sp-field" style={{ minWidth: '180px' }}>
                      <label htmlFor="apply-doc-cat">Category</label>
                      <select
                        id="apply-doc-cat"
                        value={docCategory}
                        onChange={(e) => setDocCategory(e.target.value)}
                      >
                        <option value="identity">Government Photo ID</option>
                        <option value="academic">Degree &amp; Transcripts</option>
                        <option value="experience">CV &amp; Experience</option>
                        <option value="supporting">Supporting Document</option>
                      </select>
                    </div>
                    <div className="sp-field" style={{ minWidth: '180px' }}>
                      <label htmlFor="apply-doc-label">Document Label</label>
                      <input
                        id="apply-doc-label"
                        value={docTypeLabel}
                        onChange={(e) => setDocTypeLabel(e.target.value)}
                        placeholder="e.g. Bachelor's Transcript"
                      />
                    </div>
                    <div className="sp-field" style={{ flex: '1 1 220px' }}>
                      <label htmlFor="apply-doc-file">
                        {replacesDocId ? 'Replacement File (PDF/JPG/PNG) *' : 'Select File (PDF/JPG/PNG) *'}
                      </label>
                      <input
                        id="apply-doc-file"
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                        required
                        onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                      />
                    </div>
                    <div className="sp-btn-row" style={{ marginTop: 0 }}>
                      <button
                        type="submit"
                        disabled={docUploading || !docFile}
                        className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                      >
                        {docUploading
                          ? 'Uploading...'
                          : replacesDocId
                            ? 'Upload Replacement'
                            : 'Upload Document'}
                      </button>
                      {replacesDocId && (
                        <button
                          type="button"
                          className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                          onClick={() => setReplacesDocId('')}
                        >
                          Cancel Replace
                        </button>
                      )}
                    </div>
                  </form>

                  {documents.length > 0 && (
                    <div style={{ display: 'grid', gap: '8px' }}>
                      {documents.map((doc) => {
                        const canReplace =
                          doc.isCurrent !== false &&
                          doc.verifiedStatus !== 'verified' &&
                          doc.verifiedStatus !== 'accepted';
                        return (
                          <div
                            key={doc.id}
                            style={{
                              padding: '12px',
                              borderRadius: '12px',
                              border: '1px solid var(--sp-border)',
                              opacity: doc.isCurrent === false ? 0.72 : 1,
                              display: 'flex',
                              flexWrap: 'wrap',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: '8px',
                            }}
                          >
                            <div>
                              <div style={{ fontWeight: 700, fontSize: '13.5px' }}>
                                {doc.type} · v{doc.versionNo || 1}
                                {doc.isCurrent === false ? ' (Superseded)' : ''}
                              </div>
                              <div style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>
                                {doc.fileName} ({doc.fileSize}) ·{' '}
                                {doc.hasStoredFile ? 'Stored on server' : 'Legacy metadata only'}
                              </div>
                            </div>
                            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                              <span className="sp-status-pill sp-status-pill--pending">
                                {doc.verifiedStatus || 'pending'}
                              </span>
                              {doc.hasStoredFile && (
                                <a
                                  href={getDocumentDownloadUrl(doc.id)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                                >
                                  View File
                                </a>
                              )}
                              {canReplace && (
                                <button
                                  type="button"
                                  className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                                  onClick={() => {
                                    setReplacesDocId(doc.id);
                                    setDocCategory(doc.category || 'academic');
                                    setDocTypeLabel(doc.type || '');
                                  }}
                                >
                                  Replace
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : (
                <>
                  <p style={{ color: 'var(--sp-muted)', fontSize: '14px' }}>
                    Upload real local files or attach instant sample documents (stored only as demo metadata
                    + preview in your browser).
                  </p>
                  <div className="sp-demo-btns">
                    {DEMO_DOC_TYPES.map((docType) => (
                      <button
                        key={docType}
                        type="button"
                        className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                        onClick={() => handleSampleFileAdd(docType)}
                      >
                        + Attach Sample {docType}
                      </button>
                    ))}
                    <label className="sp-p-btn sp-p-btn--primary sp-p-btn--sm" style={{ cursor: 'pointer' }}>
                      <span>Choose Local File</span>
                      <input
                        type="file"
                        style={{ display: 'none' }}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleSampleFileAdd('Uploaded Supporting Document', f);
                        }}
                      />
                    </label>
                  </div>

                  {documents.length > 0 && (
                    <div className="sp-grid-2">
                      <div style={{ display: 'grid', gap: '8px' }}>
                        {documents.map((doc) => (
                          <div
                            key={doc.id}
                            style={{
                              padding: '12px',
                              borderRadius: '12px',
                              border: '1px solid var(--sp-border)',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                            }}
                          >
                            <div>
                              <div style={{ fontWeight: 700, fontSize: '13.5px' }}>{doc.type}</div>
                              <div style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>
                                {doc.fileName} ({doc.fileSize})
                              </div>
                            </div>
                            <button
                              type="button"
                              className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                              onClick={() => setPreviewDoc(doc)}
                            >
                              Preview
                            </button>
                          </div>
                        ))}
                      </div>

                      {previewDoc && (
                        <div className="sp-card-box" style={{ background: 'var(--sp-bg)' }}>
                          <span className="sp-badge-pill">Document Preview</span>
                          <div style={{ fontWeight: 700 }}>{previewDoc.fileName}</div>
                          <p style={{ fontSize: '13.5px', color: 'var(--sp-muted)', marginTop: '8px' }}>
                            {previewDoc.previewText}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {step === 6 && (
            <div style={{ display: 'grid', gap: '12px' }}>
              <h2 className="sp-h3">Review Your Application</h2>
              <p>
                <strong>Institution:</strong> {selectedOffering?.universityName || 'Not selected'}
              </p>
              <p>
                <strong>Programme &amp; Course:</strong> {selectedOffering?.programmeName || ''} —{' '}
                {selectedOffering?.courseTitle || selectedCourse?.title || 'Not selected'}
              </p>
              <p>
                <strong>Offering &amp; Intake:</strong> {selectedOffering?.offeringCode || '—'} ·{' '}
                {selectedOffering?.intakeLabel || '—'} · {selectedOffering?.studyMode || '—'} (
                {selectedOffering?.durationMonths || selectedCourse?.months || '—'} months)
              </p>
              <p>
                <strong>Applicant:</strong> {personal.fullName} · DOB {personal.dateOfBirth}
              </p>
              <p>
                <strong>Academic:</strong> {academic.highestQualification} — {academic.institution} (
                {academic.score})
              </p>
              <p>
                <strong>Contact &amp; Address:</strong> {contact.email} · {contact.phone} ·{' '}
                {contact.addressLine ? `${contact.addressLine}, ` : ''}
                {contact.city} {contact.postalCode || ''} (
                {getCountryConfig(contact.countryCode).name})
              </p>
              <p>
                <strong>Uploaded Documents:</strong> {documents.map((d) => d.fileName).join(', ')}
              </p>
              <label
                htmlFor="app-declaration"
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                  padding: '12px 14px',
                  borderRadius: '12px',
                  background: 'var(--sp-bg)',
                  border: '1px solid var(--sp-border)',
                  cursor: 'pointer',
                }}
              >
                <input
                  id="app-declaration"
                  type="checkbox"
                  style={{ width: 'auto', marginTop: '3px' }}
                  checked={declarationAccepted}
                  onChange={(e) => {
                    setDeclarationAccepted(e.target.checked);
                    setError('');
                  }}
                />
                <span style={{ fontSize: '13.5px', lineHeight: 1.5 }}>
                  <strong>Declaration:</strong> I declare that all personal, academic, and contact
                  details supplied above are accurate and that this submission records a Phase 1
                  university admission demonstration.
                </span>
              </label>
            </div>
          )}

          <div className="sp-btn-row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              {step > 1 && (
                <button
                  type="button"
                  className="sp-p-btn sp-p-btn--outline"
                  onClick={() => setStep((s) => s - 1)}
                >
                  ← Back
                </button>
              )}
              <button
                type="button"
                className="sp-p-btn sp-p-btn--outline"
                disabled={submitting}
                onClick={handleSaveDraft}
              >
                Save Draft &amp; Continue Later
              </button>
            </div>

            {step < 6 ? (
              <button
                type="button"
                className="sp-p-btn sp-p-btn--primary"
                onClick={() => {
                  if (validateCurrentStep()) setStep((s) => s + 1);
                }}
              >
                Next Step →
              </button>
            ) : (
              <button
                type="button"
                className="sp-p-btn sp-p-btn--primary"
                disabled={submitting}
                onClick={handleSubmit}
              >
                {submitting ? 'Submitting...' : 'Submit Application'}
              </button>
            )}
          </div>
        </section>
      )}
    </IntegratedAccountLayout>
  );
}

/* ---------- 4. Application Tracking (Rule 5: Focus on status, NO fee clutter) ---------- */
function getApplicationProgressMeta(status, paid) {
  switch (status) {
    case 'draft':
      return { percent: 20, nextAction: 'Resume draft and submit declaration' };
    case 'submitted':
      return { percent: 40, nextAction: 'Awaiting initial admissions document check' };
    case 'under_review':
      return { percent: 55, nextAction: 'Faculty & admissions evaluation in progress' };
    case 'more_info_required':
      return { percent: 50, nextAction: 'Upload clearer transcript / supporting file' };
    case 'rejected':
      return { percent: 100, nextAction: 'Application closed — review remarks or apply to another track' };
    case 'approved':
      return paid
        ? { percent: 100, nextAction: 'Payment confirmed — enrolment active' }
        : { percent: 78, nextAction: 'Proceed to tuition payment to confirm your enrolment' };
    case 'payment_pending':
      return { percent: 82, nextAction: 'Payment submitted — awaiting administrator verification' };
    case 'enrolled':
      return { percent: 100, nextAction: 'Active enrolment confirmed' };
    default:
      return { percent: 40, nextAction: 'Monitor review status' };
  }
}

const APPLICATION_FILTER_TABS = [
  { id: 'all', label: 'All' },
  { id: 'draft', label: 'Drafts' },
  { id: 'in_review', label: 'In Review' },
  { id: 'action_required', label: 'Action Required' },
  { id: 'approved_enrolled', label: 'Approved & Enrolled' },
  { id: 'closed', label: 'Closed' },
];

function matchesApplicationFilter(app, filterId) {
  const s = String(app?.status || '').toLowerCase();
  if (filterId === 'all') return true;
  if (filterId === 'draft') return s === 'draft';
  if (filterId === 'in_review') return s === 'submitted' || s === 'under_review';
  if (filterId === 'action_required') return s === 'more_info_required';
  if (filterId === 'approved_enrolled') return s === 'approved' || s === 'payment_pending' || s === 'enrolled';
  if (filterId === 'closed') return s === 'rejected' || s === 'withdrawn';
  return true;
}

export function ApplicationTrackingPage() {
  const { user, isApiSession, tick, refresh, refreshAccountSummary } = usePlatform();
  const { applicationId: routeAppId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const selectedAppId = routeAppId || searchParams.get('id') || '';

  const [apiApps, setApiApps] = useState([]);
  const [apiPayments, setApiPayments] = useState([]);
  const [loading, setLoading] = useState(Boolean(isApiSession));
  const [loadError, setLoadError] = useState('');
  const [reloadNonce, setReloadNonce] = useState(0);

  const [detailApp, setDetailApp] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [detailReloadNonce, setDetailReloadNonce] = useState(0);

  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewDoc, setPreviewDoc] = useState(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let cancelled = false;
    if (!isApiSession) {
      setLoading(false);
      setLoadError('');
      return undefined;
    }
    setLoading(true);
    setLoadError('');
    Promise.all([
      fetchApplicationsApi(),
      fetchPaymentsApi().catch(() => []),
    ])
      .then(([apps, pays]) => {
        if (cancelled) return;
        setApiApps(Array.isArray(apps) ? apps : []);
        setApiPayments(Array.isArray(pays) ? pays : []);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err?.message || 'Unable to load your applications. Please retry.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isApiSession, user.id, tick, reloadNonce]);

  const applications = isApiSession
    ? apiApps
    : admissionsService.listStudentApplications(user.id);

  useEffect(() => {
    let cancelled = false;
    if (!selectedAppId) {
      setDetailApp(null);
      setDetailError('');
      setDetailLoading(false);
      return undefined;
    }

    if (!isApiSession) {
      const found = admissionsService.listStudentApplications(user.id).find((a) => a.id === selectedAppId) || null;
      setDetailApp(found);
      setDetailError(found ? '' : 'Application not found or you do not have permission to view it.');
      setDetailLoading(false);
      return undefined;
    }

    setDetailLoading(true);
    setDetailError('');
    fetchApplicationByIdApi(selectedAppId)
      .then((app) => {
        if (cancelled) return;
        if (!app) {
          setDetailApp(null);
          setDetailError('Application not found or you do not have permission to view it.');
        } else {
          setDetailApp(app);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setDetailApp(null);
        setDetailError(err?.message || 'Unable to load application details.');
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedAppId, isApiSession, user.id, tick, detailReloadNonce]);

  const openApplicationDetails = (appId) => {
    setPreviewDoc(null);
    setNotice('');
    if (routeAppId) {
      navigate(`/student/applications?id=${encodeURIComponent(appId)}`);
    } else {
      setSearchParams({ id: appId });
    }
  };

  const closeApplicationDetails = () => {
    setPreviewDoc(null);
    setDetailError('');
    if (routeAppId) {
      navigate('/student/applications');
    } else {
      setSearchParams({});
    }
  };

  const handleReuploadSample = async (app) => {
    const newDoc = documentsService.buildSampleDocument('Updated High-Resolution Transcript');
    try {
      if (isApiSession) {
        await resubmitApplicationDocsApi({
          applicationId: app.id,
          documents: [...(app.documents || []), newDoc],
          note: 'Applicant provided updated scan',
        });
      } else {
        admissionsService.resubmitDocuments(
          app.id,
          [...(app.documents || []), newDoc],
          'Applicant provided updated scan'
        );
      }
      refresh();
      setReloadNonce((n) => n + 1);
      setDetailReloadNonce((n) => n + 1);
      setNotice(`Updated documents uploaded for ${app.referenceId}. Status moved to Under Review.`);
    } catch (err) {
      setNotice(err?.message || 'Unable to upload updated documents.');
    }
  };

  const filteredApplications = applications.filter((app) => {
    if (!matchesApplicationFilter(app, statusFilter)) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    const haystack = [
      app.referenceId,
      app.courseTitle,
      app.programmeName,
      app.universityName,
      app.offeringCode,
      app.intakeLabel,
      statusLabel(app.status),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });

  const renderPaymentBanner = (appId) => {
    const refundedPayment = isApiSession
      ? apiPayments.find((p) => p.applicationId === appId && p.status === 'refunded') || null
      : null;
    if (!refundedPayment) return null;
    return (
      <div className="sp-notice-banner sp-notice-banner--err" role="status" style={{ marginTop: '10px' }}>
        <strong>Payment Refunded (Demo):</strong> Transaction {refundedPayment.transactionRef} has been refunded. Enrolment and Smart Campus access are suspended.
      </div>
    );
  };

  const renderDetailView = () => {
    if (detailLoading) {
      return (
        <div className="sp-card-box" aria-busy="true" aria-label="Loading application details" style={{ display: 'grid', gap: '12px' }}>
          <div style={{ height: '22px', width: '40%', borderRadius: '8px', background: '#f1f5f9' }} />
          <div style={{ height: '16px', width: '65%', borderRadius: '8px', background: '#f1f5f9' }} />
          <div style={{ height: '96px', borderRadius: '10px', background: '#f8fafc' }} />
        </div>
      );
    }

    if (detailError || !detailApp) {
      return (
        <div className="sp-card-box" style={{ display: 'grid', gap: '12px' }}>
          <div className="sp-notice-banner sp-notice-banner--err" role="alert">
            {detailError || 'Application not found or you do not have permission to view it.'}
          </div>
          <div className="sp-btn-row" style={{ marginTop: 0 }}>
            <button type="button" className="sp-p-btn sp-p-btn--outline sp-p-btn--sm" onClick={closeApplicationDetails}>
              ← Back to My Applications
            </button>
            <button
              type="button"
              className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
              onClick={() => setDetailReloadNonce((n) => n + 1)}
            >
              Retry
            </button>
          </div>
        </div>
      );
    }

    const app = detailApp;
    const paid = isApiSession
      ? apiPayments.some((p) => p.applicationId === app.id && p.status === 'succeeded')
      : Boolean(paymentsService.getPaymentForApplication(app.id));
    const hasPendingPayment = isApiSession
      ? apiPayments.some((p) => p.applicationId === app.id && p.status === 'pending')
      : false;
    const meta = getApplicationProgressMeta(app.status, paid);
    const canPay = (app.status === 'approved' || app.status === 'payment_pending') && !paid;
    const isEnrolled = app.status === 'enrolled';
    const personal = app.personal || {};
    const academic = app.academic || {};
    const contact = app.contact || {};

    return (
      <div style={{ display: 'grid', gap: '16px' }} data-testid="application-detail-view">
        <div>
          <button
            type="button"
            className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
            onClick={closeApplicationDetails}
          >
            ← Back to My Applications
          </button>
        </div>

        {/* Summary & Actions Header */}
        <article className="sp-card-box">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--sp-muted)' }}>
                Reference: {app.referenceId} · {app.status === 'draft' ? 'Draft Saved' : 'Submitted'}{' '}
                {formatShortDate(app.submittedAt || app.createdAt)} · Updated {formatShortDate(app.updatedAt)}
              </div>
              <h2 className="sp-h2" style={{ marginTop: '4px', marginBottom: '4px' }}>
                {app.courseTitle || app.programmeName || 'Programme Application'}
              </h2>
              <div style={{ fontSize: '14px', color: 'var(--sp-muted)' }}>
                <strong>{app.universityName || 'Partner University'}</strong>
                {app.universityCountry ? ` · ${app.universityCountry}` : ''}
                {app.offeringCode ? ` · ${app.offeringCode}` : ''}
                {app.intakeLabel ? ` · Intake: ${app.intakeLabel}` : ''}
              </div>
            </div>
            <span className={`sp-status-pill sp-status-pill--${app.status}`} data-testid="detail-status-pill">
              Decision / Status: {statusLabel(app.status)}
            </span>
          </div>

          <div style={{ marginTop: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px', gap: '8px', flexWrap: 'wrap' }}>
              <span>Required Next Action: {meta.nextAction}</span>
              <span>{meta.percent}%</span>
            </div>
            <div className="sp-progress-bar">
              <span style={{ width: `${meta.percent}%` }} />
            </div>
          </div>

          {renderPaymentBanner(app.id)}

          <div className="sp-btn-row" style={{ marginTop: '14px' }}>
            {app.status === 'draft' && (
              <Link
                to={`/student/apply?draft=${encodeURIComponent(app.id)}`}
                className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
              >
                Continue Incomplete Application (Step {app.currentStep || 1} of 6) →
              </Link>
            )}
            {canPay && (
              <Link
                to={`/student/payment/${encodeURIComponent(app.id)}`}
                className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
              >
                {hasPendingPayment ? 'View Payment Status →' : 'Proceed to Tuition Payment →'}
              </Link>
            )}
            {isEnrolled && (
              <>
                <Link to="/student/enrollments" className="sp-p-btn sp-p-btn--primary sp-p-btn--sm">
                  View Enrolment →
                </Link>
                <Link to="/student/receipts" className="sp-p-btn sp-p-btn--outline sp-p-btn--sm">
                  View Official Receipt
                </Link>
              </>
            )}
            {app.status === 'more_info_required' && (
              <button
                type="button"
                className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                onClick={() => handleReuploadSample(app)}
              >
                Upload Requested Sample Document
              </button>
            )}
          </div>
        </article>

        {/* Programme & University Information */}
        <article className="sp-card-box" aria-labelledby="prog-univ-heading">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
            <h3 id="prog-univ-heading" className="sp-h3" style={{ margin: 0 }}>
              Programme &amp; University Information
            </h3>
            {app.courseSlug && (
              <Link to={`/courses/${app.courseSlug}`} className="sp-p-btn sp-p-btn--outline sp-p-btn--sm">
                View Programme Page →
              </Link>
            )}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px', fontSize: '13.5px' }}>
            <div>
              <div style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>University / Institution</div>
              <strong>{app.universityName || 'Pending Assignment'}</strong>
              {app.universityCountry ? <div style={{ color: 'var(--sp-muted)' }}>{app.universityCountry}</div> : null}
            </div>
            <div>
              <div style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>Programme &amp; Course</div>
              <strong>{app.courseTitle || '—'}</strong>
              {app.programmeName ? <div style={{ color: 'var(--sp-muted)' }}>{app.programmeName}</div> : null}
            </div>
            <div>
              <div style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>Level &amp; Study Mode</div>
              <strong>{app.courseLevel || 'Postgraduate'}</strong>
              <div style={{ color: 'var(--sp-muted)' }}>
                {app.studyMode || 'Online / Hybrid'}
                {app.durationMonths ? ` · ${app.durationMonths} months` : ''}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>Offering &amp; Intake</div>
              <strong>{app.offeringCode || 'Standard Offering'}</strong>
              <div style={{ color: 'var(--sp-muted)' }}>
                {app.intakeLabel || 'Upcoming Intake'}
                {app.applicationDeadline ? ` · Deadline: ${app.applicationDeadline}` : ''}
              </div>
            </div>
          </div>
        </article>

        {/* Admission Decisions & Authorized Review Comments */}
        <article className="sp-card-box" aria-labelledby="decision-comments-heading">
          <h3 id="decision-comments-heading" className="sp-h3" style={{ marginTop: 0, marginBottom: '10px' }}>
            Admission Decision &amp; Authorized Review Comments
          </h3>
          <div
            style={{
              padding: '12px 14px',
              borderRadius: '12px',
              background: 'var(--sp-bg)',
              border: '1px solid var(--sp-border)',
              fontSize: '14px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '6px' }}>
              <strong>Current Official Decision: {statusLabel(app.status)}</strong>
              <span style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>
                Updated {formatShortDate(app.updatedAt)}
              </span>
            </div>
            <p style={{ margin: 0, color: 'var(--sp-muted)' }}>
              {app.reviewNote || 'No official review remarks recorded yet.'}
            </p>
          </div>

          {app.institutionRecommendation && app.institutionRecommendation !== 'none' && (
            <div
              style={{
                marginTop: '10px',
                padding: '10px 14px',
                borderRadius: '12px',
                background: 'var(--sp-bg)',
                border: '1px solid var(--sp-border)',
                fontSize: '13.5px',
              }}
            >
              <strong>Partner Institution Recommendation:</strong>{' '}
              <span style={{ textTransform: 'capitalize', fontWeight: 600 }}>
                {app.institutionRecommendation.replace(/_/g, ' ')}
              </span>
              {app.institutionRecommendedAt ? ` (${formatShortDate(app.institutionRecommendedAt)})` : ''}
              {app.institutionRecommendationNote ? (
                <div style={{ marginTop: '4px', color: 'var(--sp-muted)' }}>
                  {app.institutionRecommendationNote}
                </div>
              ) : null}
            </div>
          )}

          <div style={{ marginTop: '12px' }}>
            <div style={{ fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
              Authorized Review History ({(app.reviewHistory || []).length})
            </div>
            {(!app.reviewHistory || app.reviewHistory.length === 0) ? (
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--sp-muted)' }}>
                No review history entries yet. Submit your application to begin admissions evaluation.
              </p>
            ) : (
              <div style={{ display: 'grid', gap: '8px' }}>
                {app.reviewHistory.map((ev, idx) => (
                  <div
                    key={`${app.id}-rev-${idx}`}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '10px',
                      background: 'var(--sp-bg)',
                      border: '1px solid var(--sp-border)',
                      fontSize: '13px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                      <strong>{ev.label}</strong>
                      <span style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>
                        {ev.actor} · {formatShortDate(ev.timestamp)}
                      </span>
                    </div>
                    <div style={{ marginTop: '4px', color: 'var(--sp-muted)' }}>{ev.note}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </article>

        {/* Application Journey Timeline */}
        {app.journey?.stages?.length > 0 && (
          <article className="sp-card-box" aria-labelledby="journey-timeline-heading">
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
              <h3 id="journey-timeline-heading" className="sp-h3" style={{ margin: 0 }}>
                Application Progress Timeline ({app.journey.completedCount}/{app.journey.totalCount} stages complete)
              </h3>
              <span style={{ fontSize: '13px', color: 'var(--sp-muted)' }}>
                {app.journey.friendlySummary}
              </span>
            </div>
            <ol style={{ margin: 0, paddingLeft: '18px', display: 'grid', gap: '8px', fontSize: '13px' }}>
              {app.journey.stages.map((st) => (
                <li key={`${app.id}-st-${st.key}`}>
                  <span style={{ fontWeight: 700 }}>{st.label}</span>{' '}
                  <span
                    className={`sp-status-pill sp-status-pill--${
                      st.state === 'completed'
                        ? 'approved'
                        : st.state === 'blocked' || st.state === 'rejected'
                          ? 'rejected'
                          : st.state === 'current'
                            ? 'under_review'
                            : 'draft'
                    }`}
                  >
                    {st.state}
                  </span>{' '}
                  <span style={{ color: 'var(--sp-muted)' }}>
                    ({st.team}{st.timestamp ? ` · ${formatShortDate(st.timestamp)}` : ''}) — {st.description}
                  </span>
                </li>
              ))}
            </ol>
          </article>
        )}

        {/* Submitted Applicant Details Summary */}
        <article className="sp-card-box" aria-labelledby="applicant-summary-heading">
          <h3 id="applicant-summary-heading" className="sp-h3" style={{ marginTop: 0, marginBottom: '12px' }}>
            Applicant Details Summary
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px', fontSize: '13.5px' }}>
            <div>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--sp-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                Personal Details
              </div>
              <div><strong>Name:</strong> {personal.fullName || app.studentName || '—'}</div>
              <div><strong>Date of Birth:</strong> {personal.dateOfBirth || '—'}</div>
              <div><strong>Nationality:</strong> {personal.nationality || '—'}</div>
            </div>
            <div>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--sp-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                Academic Background
              </div>
              <div><strong>Qualification:</strong> {academic.highestQualification || '—'}</div>
              <div><strong>Institution:</strong> {academic.institution || '—'}</div>
              <div>
                <strong>Score / Year:</strong> {academic.score || '—'}
                {academic.graduationYear ? ` (${academic.graduationYear})` : ''}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--sp-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>
                Contact &amp; Declaration
              </div>
              <div><strong>Email:</strong> {contact.email || app.studentEmail || '—'}</div>
              <div><strong>Phone:</strong> {contact.phone || '—'}</div>
              <div><strong>Location:</strong> {[contact.city, contact.countryCode].filter(Boolean).join(', ') || '—'}</div>
              <div><strong>Declaration:</strong> {app.declarationAccepted ? 'Accepted' : 'Pending'}</div>
            </div>
          </div>
        </article>

        {/* Documents & Version History */}
        <article className="sp-card-box">
          {isApiSession ? (
            <CandidateApplicationDocsPanel
              application={app}
              onUploaded={() => {
                refresh();
                setReloadNonce((n) => n + 1);
                setDetailReloadNonce((n) => n + 1);
                if (refreshAccountSummary) refreshAccountSummary();
              }}
            />
          ) : (
            <div style={{ fontSize: '13.5px', color: 'var(--sp-muted)' }}>
              Uploaded documents: {(app.documents || []).length}
            </div>
          )}

          {(app.documents || []).length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '12px' }}>
              {app.documents.map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                  onClick={() => setPreviewDoc(doc)}
                >
                  Preview: {doc.fileName}
                </button>
              ))}
            </div>
          )}
        </article>
      </div>
    );
  };

  return (
    <IntegratedAccountLayout
      title="My Applications"
      subtitle="Track your applications, continue incomplete drafts, inspect programme details, and review official admissions remarks."
    >
      {notice && (
        <div className="sp-notice-banner sp-notice-banner--ok" role="status">
          {notice}
        </div>
      )}

      {loadError && (
        <div
          className="sp-notice-banner sp-notice-banner--err"
          role="alert"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}
        >
          <span>{loadError}</span>
          <button
            type="button"
            className="st-btn-outline"
            style={{ padding: '6px 14px', fontSize: '12.5px' }}
            onClick={() => setReloadNonce((n) => n + 1)}
          >
            Retry
          </button>
        </div>
      )}

      {selectedAppId ? (
        renderDetailView()
      ) : loading ? (
        <div style={{ display: 'grid', gap: '14px' }} aria-busy="true" aria-label="Loading applications">
          {[1, 2].map((n) => (
            <div key={n} className="sp-card-box st-skeleton" style={{ minHeight: '140px' }} />
          ))}
        </div>
      ) : applications.length === 0 && !loadError ? (
        <div className="sp-card-box" style={{ display: 'grid', gap: '12px' }}>
          <h2 className="sp-h3" style={{ margin: 0 }}>No applications yet</h2>
          <p style={{ margin: 0, color: 'var(--sp-muted)' }}>
            You have not started or submitted any admission applications yet. Select a programme to begin your application.
          </p>
          <div className="sp-btn-row" style={{ marginTop: 0 }}>
            <Link to="/student/apply" className="sp-p-btn sp-p-btn--primary">
              Start Your First Application
            </Link>
            <Link to="/courses" className="sp-p-btn sp-p-btn--outline">
              Explore Programmes
            </Link>
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '16px' }}>
          {/* Filter & Search Bar */}
          <div
            className="sp-card-box"
            style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }} role="tablist" aria-label="Filter applications by status">
              {APPLICATION_FILTER_TABS.map((tab) => {
                const count = applications.filter((a) => matchesApplicationFilter(a, tab.id)).length;
                const active = statusFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={`sp-p-btn sp-p-btn--sm ${active ? 'sp-p-btn--primary' : 'sp-p-btn--outline'}`}
                    onClick={() => setStatusFilter(tab.id)}
                  >
                    {tab.label} ({count})
                  </button>
                );
              })}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', flex: '1 1 260px', justifyContent: 'flex-end' }}>
              <input
                type="search"
                aria-label="Search applications"
                placeholder="Search reference, programme, university..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  minWidth: '200px',
                  flex: '1 1 200px',
                  maxWidth: '300px',
                  height: '34px',
                  padding: '0 12px',
                  borderRadius: '10px',
                  border: '1px solid var(--sp-border)',
                  fontSize: '13px',
                }}
              />
              <Link to="/student/apply" className="sp-p-btn sp-p-btn--primary sp-p-btn--sm">
                + New Application
              </Link>
            </div>
          </div>

          {filteredApplications.length === 0 ? (
            <div className="sp-card-box" style={{ display: 'grid', gap: '10px' }}>
              <p style={{ margin: 0, color: 'var(--sp-muted)' }}>
                No applications match the selected filter or search query.
              </p>
              <div className="sp-btn-row" style={{ marginTop: 0 }}>
                <button
                  type="button"
                  className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                  onClick={() => {
                    setStatusFilter('all');
                    setSearchQuery('');
                  }}
                >
                  Clear Filters
                </button>
              </div>
            </div>
          ) : (
            filteredApplications.map((app) => {
              const paid = isApiSession
                ? apiPayments.some((p) => p.applicationId === app.id && p.status === 'succeeded')
                : Boolean(paymentsService.getPaymentForApplication(app.id));
              const hasPendingPayment = isApiSession
                ? apiPayments.some((p) => p.applicationId === app.id && p.status === 'pending')
                : false;
              const meta = getApplicationProgressMeta(app.status, paid);
              const canPay =
                (app.status === 'approved' || app.status === 'payment_pending') && !paid;
              const isEnrolled = app.status === 'enrolled';
              return (
                <article key={app.id} className="sp-card-box" data-testid={`application-card-${app.id}`}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      flexWrap: 'wrap',
                      gap: '10px',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--sp-muted)' }}>
                        {app.referenceId} · {app.status === 'draft' ? 'Saved' : 'Submitted'}{' '}
                        {formatShortDate(app.submittedAt || app.createdAt)}
                        {app.intakeLabel ? ` · Intake: ${app.intakeLabel}` : ''}
                      </div>
                      <h2 className="sp-h3" style={{ marginTop: '2px', marginBottom: '2px' }}>
                        {app.courseTitle || app.programmeName || 'Programme Application'}
                      </h2>
                      <div style={{ fontSize: '13.5px', color: 'var(--sp-muted)' }}>
                        Institution: <strong>{app.universityName || 'Pending Institution Assignment'}</strong>
                        {app.programmeName ? ` · Programme: ${app.programmeName}` : ''}
                        {app.offeringCode ? ` (${app.offeringCode})` : ''}
                      </div>
                    </div>
                    <span className={`sp-status-pill sp-status-pill--${app.status}`}>
                      Decision / Status: {statusLabel(app.status)}
                    </span>
                  </div>

                  <div style={{ marginTop: '12px' }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        marginBottom: '6px',
                        gap: '8px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <span>
                        {app.status === 'draft'
                          ? `Incomplete Draft · Step ${app.currentStep || 1} of 6`
                          : `Required Next Action: ${meta.nextAction}`}
                      </span>
                      <span>{meta.percent}%</span>
                    </div>
                    <div className="sp-progress-bar">
                      <span style={{ width: `${meta.percent}%` }} />
                    </div>
                  </div>

                  {app.institutionRecommendation && app.institutionRecommendation !== 'none' && (
                    <div
                      style={{
                        marginTop: '10px',
                        padding: '8px 12px',
                        borderRadius: '10px',
                        background: 'var(--sp-bg)',
                        border: '1px solid var(--sp-border)',
                        fontSize: '13.5px',
                      }}
                    >
                      <strong>Institution Recommendation:</strong>{' '}
                      <span style={{ textTransform: 'capitalize' }}>
                        {app.institutionRecommendation.replace(/_/g, ' ')}
                      </span>
                      {app.institutionRecommendationNote ? ` — ${app.institutionRecommendationNote}` : ''}
                    </div>
                  )}

                  {renderPaymentBanner(app.id)}

                  {app.reviewNote && (
                    <p style={{ fontSize: '13.5px', color: 'var(--sp-muted)', marginTop: '10px', marginBottom: 0 }}>
                      <strong>Latest Remark:</strong> {app.reviewNote}
                    </p>
                  )}

                  <div className="sp-btn-row" style={{ marginTop: '12px' }}>
                    <button
                      type="button"
                      className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                      onClick={() => openApplicationDetails(app.id)}
                    >
                      View Details
                    </button>
                    {app.status === 'draft' && (
                      <Link
                        to={`/student/apply?draft=${encodeURIComponent(app.id)}`}
                        className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                      >
                        Continue Application →
                      </Link>
                    )}
                    {canPay && (
                      <Link
                        to={`/student/payment/${encodeURIComponent(app.id)}`}
                        className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                      >
                        {hasPendingPayment ? 'View Payment Status →' : 'Proceed to Tuition Payment →'}
                      </Link>
                    )}
                    {isEnrolled && (
                      <Link
                        to="/student/enrollments"
                        className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                      >
                        Enrolment Confirmed · View Details →
                      </Link>
                    )}
                    {app.status === 'more_info_required' && (
                      <button
                        type="button"
                        className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                        onClick={() => openApplicationDetails(app.id)}
                      >
                        Upload Requested Documents →
                      </button>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {previewDoc && (
        <div
          className="sp-card-box"
          style={{ marginTop: '20px', background: 'var(--sp-chip)' }}
          role="region"
          aria-label="Document preview"
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong>{previewDoc.fileName}</strong>
            <button
              type="button"
              className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
              onClick={() => setPreviewDoc(null)}
            >
              Close Preview
            </button>
          </div>
          <p style={{ marginTop: '8px', fontSize: '14px' }}>{previewDoc.previewText || 'Preview not available for binary file. Use View File to open.'}</p>
        </div>
      )}
    </IntegratedAccountLayout>
  );
}

/* ---------- 5. Course Payment Page & History ---------- */
export function StudentPaymentsPage() {
  const { applicationId } = useParams();
  const navigate = useNavigate();
  const { user, isApiSession, tick, refresh } = usePlatform();

  const [apiState, setApiState] = useState({
    applications: [],
    payments: [],
    receipts: [],
    enrollments: [],
  });
  const [loading, setLoading] = useState(Boolean(isApiSession));
  const [loadError, setLoadError] = useState('');
  const [reloadNonce, setReloadNonce] = useState(0);
  const [receiptError, setReceiptError] = useState('');
  const { courses: publishedCourses } = usePublishedCourses();

  useEffect(() => {
    let cancelled = false;
    if (!isApiSession) {
      setLoading(false);
      setLoadError('');
      return undefined;
    }
    setLoading(true);
    setLoadError('');
    Promise.all([
      fetchApplicationsApi(),
      fetchPaymentsApi(),
      fetchCandidateReceiptsApi().catch(() => []),
      fetchEnrollmentsApi().catch(() => []),
    ])
      .then(([applications, payments, receipts, enrollments]) => {
        if (!cancelled) setApiState({ applications, payments, receipts, enrollments });
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err?.message || 'Unable to load payment details. Please retry.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isApiSession, user.id, tick, reloadNonce]);

  const applications = isApiSession
    ? apiState.applications
    : admissionsService.listStudentApplications(user.id);
  const approvedApps = applications.filter((a) =>
    ['approved', 'payment_pending'].includes(a.status)
  );
  const activeAppId = applicationId || approvedApps[0]?.id;

  const summary = (() => {
    if (!activeAppId) return null;
    if (!isApiSession) return paymentsService.getSummaryForApplication(activeAppId);
    const app = apiState.applications.find((a) => a.id === activeAppId);
    if (!app) return null;
    const rawSlug = String(app.courseSlug || '').trim().toLowerCase();
    const course =
      (Array.isArray(publishedCourses) ? publishedCourses : []).find(
        (c) => String(c.slug || '').toLowerCase() === rawSlug
      ) ||
      coursesService.getCourseBySlugOrId(app.courseSlug) || {
        slug: app.courseSlug,
        title: app.courseTitle || 'Approved Programme',
        university: app.universityName || 'Partner Institution',
        feeInr: Number(app.offeringFeeAmount || app.feeAmount || 0),
      };
    const pricing = resolveCoursePricing(course, user.countryCode || 'IN');
    const completedPayment =
      apiState.payments.find((p) => p.applicationId === activeAppId && p.status === 'succeeded') ||
      null;
    const pendingPayment =
      apiState.payments.find((p) => p.applicationId === activeAppId && p.status === 'pending') ||
      null;
    const enrollment =
      apiState.enrollments.find((e) => e.applicationId === activeAppId && e.status === 'active') ||
      null;
    return {
      application: app,
      student: user,
      course,
      pricing,
      completedPayment,
      pendingPayment,
      enrollment,
    };
  })();

  const payments = isApiSession
    ? apiState.payments
    : paymentsService.listStudentPayments(user.id);
  const enrollments = isApiSession
    ? apiState.enrollments
    : enrollmentsService.listStudentEnrollments(user.id);

  const [method, setMethod] = useState('Bank Transfer / UPI Settlement');
  const [paymentOutcome, setPaymentOutcome] = useState(null);
  const [paying, setPaying] = useState(false);

  const handlePay = async () => {
    if (!summary?.application?.id || paying) return;
    if (!isApiSession) {
      setPaymentOutcome({
        ok: false,
        message: 'Live backend session required to submit tuition payments.',
      });
      return;
    }
    setPaying(true);
    try {
      const res = await processPaymentApi({
        applicationId: summary.application.id,
        method,
      });
      refresh();
      setPaymentOutcome(res);
    } catch (err) {
      setPaymentOutcome({ ok: false, message: err?.message || 'Unable to submit payment.' });
    } finally {
      setPaying(false);
    }
  };

  return (
    <IntegratedAccountLayout
      title="My Payments"
      subtitle="Submit tuition fee settlement for approved applications and review verified payments and enrolments."
    >
      <div className="sp-notice-banner" role="note">
        <strong>Verification Policy:</strong> Tuition amounts and currency are calculated
        authoritatively on the server from your approved programme schedule. Enrolment is confirmed
        once an admissions administrator verifies payment receipt.
      </div>

      {loadError && (
        <div
          className="sp-notice-banner sp-notice-banner--err"
          role="alert"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}
        >
          <span>{loadError}</span>
          <button
            type="button"
            className="st-btn-outline"
            style={{ padding: '6px 14px', fontSize: '12.5px' }}
            onClick={() => setReloadNonce((n) => n + 1)}
          >
            Retry
          </button>
        </div>
      )}

      {loading && (
        <div className="sp-card-box" aria-busy="true" style={{ marginBottom: '16px' }}>
          Loading payment records...
        </div>
      )}

      {paymentOutcome && !paymentOutcome.ok && (
        <div className="sp-notice-banner sp-notice-banner--err" role="alert">
          Payment Submission Failed:{' '}
          {paymentOutcome.message || paymentOutcome.payment?.transactionRef || 'Please try again.'}
        </div>
      )}

      {paymentOutcome?.ok && paymentOutcome?.pending && (
        <div className="sp-notice-banner" role="status">
          Payment Recorded ({paymentOutcome.payment?.transactionRef}) —{' '}
          <strong>Pending Administrator Verification</strong>. Your enrolment will be confirmed once
          an administrator verifies receipt.
        </div>
      )}

      {paymentOutcome?.ok && !paymentOutcome?.pending && paymentOutcome?.enrollment && (
        <div className="sp-notice-banner sp-notice-banner--ok" role="status">
          Payment Confirmed ({paymentOutcome.payment.transactionRef})! Enrolment{' '}
          <strong>{paymentOutcome.enrollment.enrollmentNumber}</strong> is now confirmed.
        </div>
      )}

      {approvedApps.length > 1 && (
        <div className="sp-tabs">
          {approvedApps.map((app) => (
            <button
              key={app.id}
              type="button"
              className={`sp-tab-btn${app.id === activeAppId ? ' is-active' : ''}`}
              onClick={() => navigate(`/student/payment/${app.id}`)}
            >
              {app.courseTitle}
            </button>
          ))}
        </div>
      )}

      {summary ? (
        <div className="sp-grid-2" style={{ marginBottom: '26px', alignItems: 'start' }}>
          <section className="sp-card-box">
            <span className="sp-badge-pill">Selected Programme Summary</span>
            <h2 className="sp-h2">{summary.course.title}</h2>
            <p style={{ color: 'var(--sp-muted)', fontSize: '14px', marginBottom: '16px' }}>
              Application {summary.application.referenceId} · Market: {summary.pricing.countryName} (
              {summary.pricing.currency})
              {summary.application.universityName ? (
                <>
                  <br />
                  {summary.application.universityName}
                  {summary.application.offeringCode ? ` · ${summary.application.offeringCode}` : ''}
                  {summary.application.intakeLabel ? ` · ${summary.application.intakeLabel}` : ''}
                </>
              ) : null}
            </p>

            <div style={{ display: 'grid', gap: '10px', fontSize: '14.5px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Programme Tuition Fee</span>
                <strong>{formatCurrencyAmount(summary.pricing.totalFee, summary.pricing.countryCode)}</strong>
              </div>
              {summary.pricing.discount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--sp-ok-ink)' }}>
                  <span>Merit / Demo Scholarship Discount</span>
                  <strong>-{formatCurrencyAmount(summary.pricing.discount, summary.pricing.countryCode)}</strong>
                </div>
              )}
              {summary.pricing.registrationCharge > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Configured Charges</span>
                  <strong>
                    {formatCurrencyAmount(summary.pricing.registrationCharge, summary.pricing.countryCode)}
                  </strong>
                </div>
              )}
              <hr style={{ border: 0, borderTop: '1px dashed var(--sp-border)' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '18px' }}>
                <strong>Final Payable Amount</strong>
                <strong style={{ color: 'var(--sp-accent)' }}>
                  {formatCurrencyAmount(summary.pricing.netPayable, summary.pricing.countryCode)}
                </strong>
              </div>
            </div>
          </section>

          <section className="sp-card-box">
            {summary.completedPayment ? (
              <div>
                <span className="sp-status-pill sp-status-pill--succeeded">Paid</span>
                <h3 className="sp-h3" style={{ marginTop: '10px' }}>
                  Payment Confirmed
                </h3>
                <p style={{ fontSize: '14px', color: 'var(--sp-muted)' }}>
                  Paid Amount:{' '}
                  <strong>
                    {formatCurrencyAmount(
                      summary.completedPayment.amountPaid,
                      summary.completedPayment.countryCode
                    )}
                  </strong>
                  <br />
                  Transaction Ref: <strong>{summary.completedPayment.transactionRef}</strong>
                  <br />
                  {summary.enrollment && (
                    <>
                      Enrollment No.: <strong>{summary.enrollment.enrollmentNumber}</strong>
                    </>
                  )}
                </p>
                <div className="sp-btn-row">
                  {(() => {
                    const rcptId =
                      summary.completedPayment.receiptId ||
                      apiState.receipts.find((r) => r.paymentId === summary.completedPayment.id)?.id;
                    return rcptId ? (
                      <button
                        type="button"
                        className="sp-p-btn sp-p-btn--outline"
                        onClick={() =>
                          openPrintableReceiptByFetcher(fetchCandidateReceiptHtmlApi, rcptId, setReceiptError)
                        }
                      >
                        Open Official Printable Receipt
                      </button>
                    ) : null;
                  })()}
                </div>
              </div>
            ) : summary.pendingPayment ? (
              <div>
                <span className="sp-status-pill sp-status-pill--pending">Pending Verification</span>
                <h3 className="sp-h3" style={{ marginTop: '10px' }}>
                  Awaiting Administrator Verification
                </h3>
                <p style={{ fontSize: '14px', color: 'var(--sp-muted)' }}>
                  Payable Amount:{' '}
                  <strong>
                    {formatCurrencyAmount(
                      summary.pendingPayment.amountPaid,
                      summary.pendingPayment.countryCode
                    )}
                  </strong>
                  <br />
                  Transaction Ref: <strong>{summary.pendingPayment.transactionRef}</strong>
                  <br />
                  Method: <strong>{summary.pendingPayment.method}</strong>
                </p>
                <p style={{ fontSize: '13.5px', color: 'var(--sp-muted)', marginTop: '8px' }}>
                  Your enrolment will be confirmed once an administrator verifies and confirms this
                  payment.
                </p>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: '14px' }}>
                <h3 className="sp-h3">Select Payment Method</h3>
                {[
                  'Bank Transfer / UPI Settlement',
                  'Corporate / Sponsorship Invoice',
                  'Education Financing Plan',
                ].map((m) => (
                  <label
                    key={m}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '10px 12px',
                      borderRadius: '12px',
                      border: '1.5px solid var(--sp-border)',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="radio"
                      name="demo-pay-method"
                      style={{ width: 'auto' }}
                      checked={method === m}
                      onChange={() => setMethod(m)}
                    />
                    <span style={{ fontSize: '14px', fontWeight: 600 }}>{m}</span>
                  </label>
                ))}

                <div className="sp-btn-row">
                  <button
                    type="button"
                    className="sp-p-btn sp-p-btn--primary"
                    disabled={paying}
                    onClick={() => handlePay()}
                  >
                    {paying ? 'Submitting Demo Payment...' : 'Submit Simulated / Demo Payment'}
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="sp-card-box" style={{ marginBottom: '24px' }}>
          <p style={{ margin: 0 }}>
            No approved application currently awaiting payment. Check{' '}
            <Link to="/student/applications" style={{ color: 'var(--sp-accent)', fontWeight: 700 }}>
              My Applications
            </Link>{' '}
            for status updates.
          </p>
        </div>
      )}

      {enrollments.length > 0 && (
        <section className="sp-card-box" style={{ marginBottom: '24px' }}>
          <h2 className="sp-h3" style={{ marginBottom: '12px' }}>
            Confirmed Enrolments
          </h2>
          <div className="sp-grid-2">
            {enrollments.map((enr) => (
              <article
                key={enr.id}
                style={{
                  padding: '16px',
                  borderRadius: '14px',
                  border: '1px solid var(--sp-border)',
                  background: 'var(--sp-bg)',
                }}
              >
                <span className={`sp-status-pill sp-status-pill--${enr.status}`}>
                  {enr.unlocked ? 'Verified & Confirmed' : enr.status}
                </span>
                <h3 className="sp-h3" style={{ marginTop: '10px', fontSize: '16.5px' }}>
                  {enr.courseTitle}
                </h3>
                <p style={{ fontSize: '13.5px', color: 'var(--sp-muted)', margin: '6px 0 0' }}>
                  Enrolment Number: <strong>{enr.enrollmentNumber}</strong>
                  <br />
                  Enrolled On: {new Date(enr.enrolledAt).toLocaleDateString()}
                </p>
              </article>
            ))}
          </div>
        </section>
      )}

      <section className="sp-card-box">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
          <h2 className="sp-h3" style={{ margin: 0 }}>
            Payment History
          </h2>
          <Link to="/student/receipts" className="sp-p-btn sp-p-btn--outline sp-p-btn--sm">
            View Official Receipts ({apiState.receipts.length})
          </Link>
        </div>
        {receiptError && (
          <div className="sp-notice-banner sp-notice-banner--err" role="alert">
            {receiptError}
          </div>
        )}
        {payments.length === 0 ? (
          <p style={{ color: 'var(--sp-muted)', fontSize: '14px' }}>No transactions yet.</p>
        ) : (
          <div className="sp-table-wrap">
            <table className="sp-table">
              <thead>
                <tr>
                  <th>Payment Reference</th>
                  <th>Application &amp; Programme</th>
                  <th>Amount</th>
                  <th>Payment Date</th>
                  <th>Status</th>
                  <th>Official Receipt</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((pay) => {
                  const matchedReceipt =
                    pay.status === 'succeeded'
                      ? (pay.receiptId
                          ? { id: pay.receiptId, receiptNumber: pay.receiptNumber }
                          : apiState.receipts.find((r) => r.paymentId === pay.id))
                      : null;
                  const payDate = pay.verifiedAt || pay.paidAt || pay.createdAt;
                  return (
                    <tr key={pay.id}>
                      <td style={{ fontWeight: 700 }}>{pay.transactionRef}</td>
                      <td>
                        <div>{pay.courseTitle}</div>
                        <small style={{ color: 'var(--sp-muted)' }}>
                          {pay.applicationRef ? `App: ${pay.applicationRef}` : ''}
                          {pay.universityName ? ` · ${pay.universityName}` : ''}
                        </small>
                      </td>
                      <td>
                        {pay.currency} {Number(pay.amountPaid).toLocaleString()}
                      </td>
                      <td>{payDate ? new Date(payDate).toLocaleDateString() : '—'}</td>
                      <td>
                        <span className={`sp-status-pill sp-status-pill--${pay.status}`}>
                          {pay.status}
                        </span>
                      </td>
                      <td>
                        {matchedReceipt?.id ? (
                          <button
                            type="button"
                            className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                            onClick={() =>
                              openPrintableReceiptByFetcher(
                                fetchCandidateReceiptHtmlApi,
                                matchedReceipt.id,
                                setReceiptError
                              )
                            }
                          >
                            {matchedReceipt.receiptNumber || 'Official Receipt'}
                          </button>
                        ) : pay.status === 'pending' ? (
                          <small style={{ color: 'var(--sp-muted)' }}>Pending verification</small>
                        ) : (
                          <small style={{ color: 'var(--sp-muted)' }}>Not available</small>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </IntegratedAccountLayout>
  );
}

/* ---------- 5b. Official Payment Receipts ---------- */
export function StudentReceiptsPage() {
  const { user, isApiSession, tick } = usePlatform();
  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    let cancelled = false;
    if (!isApiSession) {
      setLoading(false);
      setError('');
      return undefined;
    }
    setLoading(true);
    setError('');
    fetchCandidateReceiptsApi()
      .then((list) => {
        if (!cancelled) setReceipts(list);
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message || 'Unable to load payment receipts.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isApiSession, user.id, tick, reloadNonce]);

  return (
    <IntegratedAccountLayout
      title="Payment Receipts"
      subtitle="Official verified tuition payment receipts. Pending or failed payment attempts never produce receipts."
    >
      {error && (
        <div
          className="sp-notice-banner sp-notice-banner--err"
          role="alert"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}
        >
          <span>{error}</span>
          <button
            type="button"
            className="st-btn-outline"
            style={{ padding: '6px 14px', fontSize: '12.5px' }}
            onClick={() => setReloadNonce((n) => n + 1)}
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="sp-card-box">Loading official receipts...</div>
      ) : receipts.length === 0 ? (
        <div className="sp-card-box">
          <p style={{ margin: 0 }}>
            No official payment receipts found yet. Receipts are issued automatically after Super Admin verification of a successful payment.
          </p>
          <div className="sp-btn-row">
            <Link to="/student/payments" className="sp-p-btn sp-p-btn--outline sp-p-btn--sm">
              Go to My Payments
            </Link>
          </div>
        </div>
      ) : (
        <div className="sp-card-box sp-table-wrap">
          <table className="sp-table">
            <thead>
              <tr>
                <th>Receipt #</th>
                <th>Application &amp; Institution</th>
                <th>Programme</th>
                <th>Amount Paid</th>
                <th>Payment Reference &amp; Date</th>
                <th>Status</th>
                <th>Official Copy</th>
              </tr>
            </thead>
            <tbody>
              {receipts.map((rcpt) => (
                <tr key={rcpt.id}>
                  <td style={{ fontWeight: 800 }}>{rcpt.receiptNumber}</td>
                  <td>
                    <div>{rcpt.universityName || '—'}</div>
                    <small style={{ color: 'var(--sp-muted)' }}>App: {rcpt.applicationRef}</small>
                  </td>
                  <td>
                    <div>{rcpt.courseTitle}</div>
                    <small style={{ color: 'var(--sp-muted)' }}>
                      {rcpt.offeringCode || ''}
                      {rcpt.intakeLabel ? ` · ${rcpt.intakeLabel}` : ''}
                    </small>
                  </td>
                  <td style={{ fontWeight: 700 }}>
                    {rcpt.currency} {Number(rcpt.amountPaid).toLocaleString()}
                  </td>
                  <td>
                    <div>{rcpt.transactionRef}</div>
                    <small style={{ color: 'var(--sp-muted)' }}>
                      Verified {new Date(rcpt.paymentVerifiedAt).toLocaleDateString()} · {rcpt.paymentMethod}
                    </small>
                  </td>
                  <td>
                    <span className={`sp-status-pill sp-status-pill--${rcpt.receiptStatus === 'issued' ? 'approved' : 'more_info_required'}`}>
                      {rcpt.receiptStatus}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                      onClick={() =>
                        openPrintableReceiptByFetcher(fetchCandidateReceiptHtmlApi, rcpt.id, setError)
                      }
                    >
                      Open Printable / PDF
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </IntegratedAccountLayout>
  );
}

/* ---------- 6. Student Enrolments ---------- */
export function StudentEnrollmentsPage() {
  const { user, isApiSession, tick } = usePlatform();
  const [apiEnrollments, setApiEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    let cancelled = false;
    if (!isApiSession) {
      setLoading(false);
      setLoadError('');
      return undefined;
    }
    setLoading(true);
    setLoadError('');
    fetchEnrollmentsApi()
      .then((list) => {
        if (!cancelled) setApiEnrollments(list);
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err?.message || 'Unable to load confirmed enrolments.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isApiSession, user.id, tick, reloadNonce]);

  const enrollments = isApiSession
    ? apiEnrollments
    : enrollmentsService.listStudentEnrollments(user.id);

  return (
    <IntegratedAccountLayout
      title="My Enrolments"
      subtitle="Confirmed institutional enrolments issued after admission approval and payment verification."
    >
      {loadError && (
        <div
          className="sp-notice-banner sp-notice-banner--err"
          role="alert"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}
        >
          <span>{loadError}</span>
          <button
            type="button"
            className="st-btn-outline"
            style={{ padding: '6px 14px', fontSize: '12.5px' }}
            onClick={() => setReloadNonce((n) => n + 1)}
          >
            Retry
          </button>
        </div>
      )}
      {loading ? (
        <div className="sp-card-box">Loading confirmed enrolments...</div>
      ) : enrollments.length === 0 ? (
        <div className="sp-card-box">
          <p>No confirmed enrolments found yet. Enrolment is confirmed once your application is approved and payment is verified.</p>
        </div>
      ) : (
        <div className="sp-grid-2">
          {enrollments.map((enr) => (
            <article key={enr.id} className="sp-card-box">
              <span className={`sp-status-pill sp-status-pill--${enr.status}`}>
                {enr.status === 'active' ? 'Confirmed Active' : enr.status}
              </span>
              <h2 className="sp-h3" style={{ marginTop: '10px', marginBottom: '4px' }}>
                {enr.courseTitle}
              </h2>
              <p style={{ fontSize: '13.5px', color: 'var(--sp-muted)', marginTop: 0 }}>
                Institution: <strong>{enr.universityName || '—'}</strong>
                {enr.programmeName ? ` · Programme: ${enr.programmeName}` : ''}
                <br />
                Intake: {enr.intakeLabel || '—'}
                {enr.offeringCode ? ` (${enr.offeringCode})` : ''}
                <br />
                Enrolment Number: <strong>{enr.enrollmentNumber}</strong>
                <br />
                Enrolled On: {new Date(enr.enrolledAt).toLocaleDateString()}
              </p>
              <div className="sp-btn-row">
                <Link
                  to="/student/receipts"
                  className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                >
                  Official Receipts
                </Link>
                <Link
                  to="/student/courses"
                  className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                >
                  My Courses →
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </IntegratedAccountLayout>
  );
}

/* ---------- 6b. My Courses (Strictly Entitlement-Backed) ---------- */
export function StudentCoursesPage() {
  const { user, isApiSession, tick } = usePlatform();
  const { courses: publishedCourses } = usePublishedCourses();
  const [entitlements, setEntitlements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    if (!isApiSession) {
      setLoading(false);
      return undefined;
    }
    setLoading(true);
    setError('');
    fetchCandidateEntitlementsApi()
      .then((list) => {
        if (!cancelled) setEntitlements(Array.isArray(list) ? list : []);
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message || 'Unable to load your enrolled programmes.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isApiSession, user.id, tick, reloadKey]);

  const activeEnrolledProgrammes = entitlements.filter((e) => Boolean(e.effectiveUnlocked));

  return (
    <IntegratedAccountLayout
      title="My Learning"
      subtitle="Programmes you have successfully paid for and been enrolled in."
    >
      {error && (
        <div className="sp-notice-banner sp-notice-banner--err" role="alert" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <span>{error}</span>
          <button
            type="button"
            className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
            onClick={() => setReloadKey((k) => k + 1)}
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="sp-card-box">Loading your enrolled programmes...</div>
      ) : activeEnrolledProgrammes.length === 0 ? (
        <div className="sp-card-box">
          <h2 className="sp-h3" style={{ marginTop: 0, marginBottom: '8px' }}>
            No enrolled programmes yet
          </h2>
          <p style={{ margin: 0, color: 'var(--sp-muted)' }}>
            Successfully paid and enrolled programmes will appear here once your admission is approved, payment is verified, and enrolment is confirmed.
          </p>
          <div className="sp-btn-row">
            <Link to="/courses" className="sp-p-btn sp-p-btn--outline sp-p-btn--sm">
              Browse Programmes
            </Link>
            <Link to="/student/applications" className="sp-p-btn sp-p-btn--primary sp-p-btn--sm">
              My Applications
            </Link>
          </div>
        </div>
      ) : (
        <div className="sp-grid-2">
          {activeEnrolledProgrammes.map((ent) => {
            const matchedCourse = publishedCourses.find((c) => c.slug === ent.courseSlug);
            const visual = getCourseMedia(matchedCourse || { slug: ent.courseSlug, title: ent.courseTitle });
            const qualLabel = ent.programmeType || matchedCourse?.degree || matchedCourse?.level || 'Programme';
            const durationMonths = ent.durationMonths || matchedCourse?.months;
            const enrolledDate = ent.enrolledAt
              ? new Date(ent.enrolledAt).toLocaleDateString()
              : new Date(ent.accessStartAt).toLocaleDateString();

            return (
              <article key={ent.id} className="sp-card-box" style={{ display: 'grid', gap: '12px', alignContent: 'start' }}>
                <div style={{ borderRadius: '10px', overflow: 'hidden', height: '150px', background: '#f1f5f9' }}>
                  <img
                    src={visual.image}
                    alt={ent.courseTitle}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                </div>
                <div>
                  <span className="sp-status-pill sp-status-pill--enrolled">
                    Active Enrolment
                  </span>
                  <h2 className="sp-h3" style={{ marginTop: '10px', marginBottom: '4px' }}>
                    {ent.courseTitle}
                  </h2>
                  <p style={{ fontSize: '13.5px', color: 'var(--sp-muted)', margin: 0, lineHeight: '1.55' }}>
                    Institution: <strong>{ent.universityName || '—'}</strong>
                    <br />
                    Qualification: {qualLabel}
                    {durationMonths ? ` · Duration: ${durationMonths} months` : ''}
                    <br />
                    Enrolment Date: {enrolledDate}
                    {ent.enrollmentNumber ? ` · Ref: ${ent.enrollmentNumber}` : ''}
                  </p>
                </div>
                <div className="sp-btn-row" style={{ marginTop: '4px' }}>
                  <Link
                    to={`/student/learning/${ent.courseSlug}`}
                    className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                  >
                    Continue Learning →
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </IntegratedAccountLayout>
  );
}

export function StudentLearningOverviewPage() {
  const { courseSlug } = useParams();
  const { user, isApiSession, tick } = usePlatform();
  const { courses: publishedCourses } = usePublishedCourses();
  const [entitlements, setEntitlements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    if (!isApiSession) {
      setLoading(false);
      setError('');
      return undefined;
    }
    setLoading(true);
    setError('');
    fetchCandidateEntitlementsApi()
      .then((list) => {
        if (!cancelled) setEntitlements(Array.isArray(list) ? list : []);
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message || 'Unable to verify enrolment access.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isApiSession, user.id, tick, reloadKey]);

  const activeEnt = entitlements.find(
    (e) => e.courseSlug === courseSlug && Boolean(e.effectiveUnlocked)
  );
  const course = publishedCourses.find((c) => c.slug === courseSlug);
  const visual = getCourseMedia(course || { slug: courseSlug, title: activeEnt?.courseTitle || '' });
  const curriculumItems = Array.isArray(course?.curriculum)
    ? course.curriculum
    : Array.isArray(course?.learn)
      ? course.learn
      : [];
  const highlightItems = Array.isArray(course?.highlights) ? course.highlights : [];

  return (
    <IntegratedAccountLayout
      title={activeEnt?.courseTitle || course?.title || 'Programme Overview'}
      subtitle="Enrolled programme information and learning overview."
    >
      {error && (
        <div
          className="sp-notice-banner sp-notice-banner--err"
          role="alert"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}
        >
          <span>{error}</span>
          <button
            type="button"
            className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
            onClick={() => setReloadKey((k) => k + 1)}
          >
            Retry
          </button>
        </div>
      )}
      {loading ? (
        <div className="sp-card-box" aria-busy="true">Verifying enrolment status...</div>
      ) : error ? null : !activeEnt ? (
        <div className="sp-card-box" data-testid="learning-access-blocked">
          <h2 className="sp-h3" style={{ marginTop: 0 }}>Enrolment Access Unavailable</h2>
          <p style={{ color: 'var(--sp-muted)' }}>
            This programme is available only with a verified payment and active confirmed enrolment.
          </p>
          <div className="sp-btn-row">
            <Link to="/student/courses" className="sp-p-btn sp-p-btn--primary sp-p-btn--sm">
              ← Back to My Learning
            </Link>
            <Link to="/student/applications" className="sp-p-btn sp-p-btn--outline sp-p-btn--sm">
              My Applications
            </Link>
          </div>
        </div>
      ) : (
        <div className="sp-card-box" style={{ display: 'grid', gap: '16px' }} data-testid="learning-detail-unlocked">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', alignItems: 'center' }}>
            <img
              src={visual.image}
              alt={activeEnt.courseTitle}
              style={{ width: '180px', height: '110px', objectFit: 'cover', borderRadius: '10px', background: '#f1f5f9', maxWidth: '100%' }}
            />
            <div style={{ flex: '1 1 260px', minWidth: 0 }}>
              <span className="sp-status-pill sp-status-pill--enrolled">Active Enrolment</span>
              <h2 className="sp-h2" style={{ margin: '8px 0 4px' }}>{activeEnt.courseTitle}</h2>
              <p style={{ margin: 0, color: 'var(--sp-muted)', fontSize: '14px' }}>
                Institution: <strong>{activeEnt.universityName}</strong> ·{' '}
                {activeEnt.programmeType || course?.degree || course?.level || 'Programme'} ·{' '}
                {activeEnt.durationMonths || course?.months || '—'} months
              </p>
              <p style={{ margin: '6px 0 0', color: 'var(--sp-muted)', fontSize: '13.5px' }}>
                Enrolment Ref: <strong>{activeEnt.enrollmentNumber}</strong> ·{' '}
                Enrolled on {new Date(activeEnt.enrolledAt || activeEnt.accessStartAt).toLocaleDateString()}
                {activeEnt.intakeLabel ? ` · Intake: ${activeEnt.intakeLabel}` : ''}
              </p>
            </div>
          </div>

          {(course?.programmeSummary || course?.tagline) && (
            <div style={{ paddingTop: '12px', borderTop: '1px solid var(--sp-border)' }}>
              <h3 className="sp-h3" style={{ marginTop: 0, marginBottom: '6px' }}>Programme Summary</h3>
              <p style={{ margin: 0, color: 'var(--sp-muted)', lineHeight: '1.6' }}>
                {course.programmeSummary || course.tagline}
              </p>
            </div>
          )}

          {highlightItems.length > 0 && (
            <div style={{ paddingTop: '12px', borderTop: '1px solid var(--sp-border)' }}>
              <h3 className="sp-h3" style={{ marginTop: 0, marginBottom: '6px' }}>Programme Highlights</h3>
              <ul style={{ margin: 0, paddingLeft: '18px', color: 'var(--sp-muted)', display: 'grid', gap: '4px', fontSize: '14px' }}>
                {highlightItems.map((item, idx) => (
                  <li key={idx}>{typeof item === 'string' ? item : item?.title || ''}</li>
                ))}
              </ul>
            </div>
          )}

          {curriculumItems.length > 0 && (
            <div style={{ paddingTop: '12px', borderTop: '1px solid var(--sp-border)' }}>
              <h3 className="sp-h3" style={{ marginTop: 0, marginBottom: '6px' }}>Curriculum Outline</h3>
              <ul style={{ margin: 0, paddingLeft: '18px', color: 'var(--sp-muted)', display: 'grid', gap: '4px', fontSize: '14px' }}>
                {curriculumItems.map((item, idx) => (
                  <li key={idx}>{typeof item === 'string' ? item : item?.title || item?.name || ''}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="sp-btn-row">
            <Link to="/student/courses" className="sp-p-btn sp-p-btn--outline sp-p-btn--sm">
              ← Back to My Learning
            </Link>
            <Link to={`/courses/${activeEnt.courseSlug}`} className="sp-p-btn sp-p-btn--outline sp-p-btn--sm">
              View Full Programme Details
            </Link>
            <Link to="/student/receipts" className="sp-p-btn sp-p-btn--primary sp-p-btn--sm">
              View Payment Receipts
            </Link>
          </div>
        </div>
      )}
    </IntegratedAccountLayout>
  );
}

/* ---------- 7. Saved Programmes (DB-Backed) ---------- */
export function SavedProgrammesPage() {
  const navigate = useNavigate();
  const { savedCourses, toggleSavedCourse, countryCode, isApiSession, refresh } = usePlatform();
  const [notice, setNotice] = useState('');
  const [removingSlug, setRemovingSlug] = useState('');
  const [stageFilter, setStageFilter] = useState('all');

  const handleRemove = async (course) => {
    if (removingSlug) return;
    setRemovingSlug(course.slug);
    setNotice('');
    try {
      await toggleSavedCourse(course.slug, 'remove');
      setNotice(`${course.title} removed from your saved programmes.`);
    } catch (err) {
      setNotice(err?.message || 'Unable to update saved programmes.');
    } finally {
      setRemovingSlug('');
    }
  };

  const handleStageChange = async (course, stage) => {
    if (!isApiSession) return;
    setNotice('');
    try {
      await setSavedCourseStageApi(course.slug, stage);
      if (refresh) refresh();
      setNotice(`${course.title} moved to ${stage.replace(/_/g, ' ')}.`);
    } catch (err) {
      setNotice(err?.message || 'Unable to update shortlist stage.');
    }
  };

  const filteredSaved = (savedCourses || []).filter(
    (c) => stageFilter === 'all' || (c.shortlistStage || 'interested') === stageFilter
  );

  return (
    <IntegratedAccountLayout
      title="Saved Programmes & Discovery"
      subtitle="Organise your shortlist into Interested, Comparing, and Ready to Apply, compare offerings, check admission readiness, and review transparent fee schedules."
    >
      {notice && (
        <div className="sp-notice-banner sp-notice-banner--ok" role="status">
          {notice}
        </div>
      )}

      {(savedCourses || []).length > 0 && (
        <div className="sp-tabs" style={{ marginBottom: '16px' }}>
          {[
            { id: 'all', label: `All (${savedCourses.length})` },
            { id: 'interested', label: 'Interested' },
            { id: 'comparing', label: 'Comparing' },
            { id: 'ready_to_apply', label: 'Ready to Apply' },
          ].map((st) => (
            <button
              key={st.id}
              type="button"
              className={`sp-tab-btn${stageFilter === st.id ? ' is-active' : ''}`}
              onClick={() => setStageFilter(st.id)}
            >
              {st.label}
            </button>
          ))}
        </div>
      )}

      {filteredSaved.length === 0 ? (
        <div className="sp-card-box">
          <p style={{ margin: 0 }}>
            {(savedCourses || []).length === 0
              ? 'You have not saved any programmes yet. Explore our catalogue or use Personalised Discovery below.'
              : 'No saved programmes in this shortlist collection yet.'}
          </p>
          <div className="sp-btn-row">
            <Link to="/courses" className="sp-p-btn sp-p-btn--primary">
              Explore Programmes →
            </Link>
          </div>
        </div>
      ) : (
        <div className="sp-grid-2">
          {filteredSaved.map((course) => {
            const pricing = coursesService.getCoursePriceForCountry(course, countryCode);
            const currentStage = course.shortlistStage || 'interested';
            return (
              <article
                key={course.slug}
                className="sp-card-box"
                style={{ cursor: 'pointer' }}
                onClick={(e) => navigateFromCardClick(e, navigate, `/courses/${course.slug}`)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <span className="sp-badge-pill" style={{ marginBottom: 0 }}>
                    {course.level === 'MBA' ? 'MBA' : 'PG Diploma'} · {course.field}
                  </span>
                  <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--sp-accent)' }}>
                    {formatCurrencyAmount(pricing.totalFee, countryCode)}
                  </span>
                </div>

                <h2 className="sp-h3" style={{ marginTop: '12px' }}>
                  <Link
                    to={`/courses/${course.slug}`}
                    style={{ color: 'inherit', textDecoration: 'none' }}
                  >
                    {course.title}
                  </Link>
                </h2>
                <p style={{ fontSize: '13.5px', color: 'var(--sp-muted)', margin: '4px 0 8px' }}>
                  {course.university} · {course.months} months ·{' '}
                  {course.hybrid ? 'Online / Hybrid' : '100% Online'}
                </p>
                <p style={{ fontSize: '14px', color: 'var(--sp-muted)', margin: 0 }}>
                  {course.tagline}
                </p>

                {isApiSession && (
                  <div className="sp-field" style={{ marginTop: '10px', maxWidth: '220px' }}>
                    <label htmlFor={`stage-${course.slug}`}>Shortlist Collection</label>
                    <select
                      id={`stage-${course.slug}`}
                      value={currentStage}
                      onChange={(e) => handleStageChange(course, e.target.value)}
                    >
                      <option value="interested">Interested</option>
                      <option value="comparing">Comparing</option>
                      <option value="ready_to_apply">Ready to Apply</option>
                    </select>
                  </div>
                )}

                <div className="sp-btn-row">
                  <Link
                    to={`/courses/${course.slug}`}
                    className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                  >
                    View Details
                  </Link>
                  <Link
                    to={`/apply?course=${encodeURIComponent(course.slug)}`}
                    className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                  >
                    Apply Now →
                  </Link>
                  <button
                    type="button"
                    className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                    disabled={removingSlug === course.slug}
                    onClick={() => handleRemove(course)}
                  >
                    {removingSlug === course.slug ? 'Removing...' : 'Remove'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <CandidateDiscoveryTools />
    </IntegratedAccountLayout>
  );
}

/* ---------- 8. Notifications ---------- */
export function NotificationsPage() {
  const { user, isApiSession, tick, refresh, refreshAccountSummary } = usePlatform();
  const [apiNotifs, setApiNotifs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    let cancelled = false;
    if (!isApiSession) {
      setLoading(false);
      setLoadError('');
      return undefined;
    }
    setLoading(true);
    setLoadError('');
    fetchNotificationsApi()
      .then((list) => {
        if (!cancelled) setApiNotifs(list);
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err?.message || 'Unable to load notifications.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isApiSession, user.id, tick, reloadNonce]);

  const notifications = isApiSession
    ? apiNotifs
    : notificationsService.listForUser(user.id);

  const handleMarkRead = async (notifId) => {
    if (isApiSession) {
      await markNotificationReadApi(notifId).catch(() => {});
      await refreshAccountSummary();
    } else {
      notificationsService.markRead(notifId);
    }
    refresh();
  };

  const [prefs, setPrefs] = useState(null);
  const [prefsLoading, setPrefsLoading] = useState(true);
  const [prefsSaving, setPrefsSaving] = useState(false);
  const [prefsNotice, setPrefsNotice] = useState('');
  const [prefsError, setPrefsError] = useState('');

  useEffect(() => {
    let cancelled = false;
    if (!isApiSession) {
      setPrefsLoading(false);
      return undefined;
    }
    fetchNotificationPreferencesApi()
      .then((p) => {
        if (!cancelled && p) setPrefs(p);
      })
      .catch((err) => {
        if (!cancelled) setPrefsError(err?.message || 'Unable to load notification preferences.');
      })
      .finally(() => {
        if (!cancelled) setPrefsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isApiSession, user.id]);

  const handleSavePrefs = async (e) => {
    e.preventDefault();
    if (!prefs || prefsSaving) return;
    setPrefsSaving(true);
    setPrefsNotice('');
    setPrefsError('');
    try {
      const saved = await updateNotificationPreferencesApi(prefs);
      if (saved) setPrefs(saved);
      setPrefsNotice('Notification preferences saved.');
    } catch (err) {
      setPrefsError(err?.message || 'Unable to save notification preferences.');
    } finally {
      setPrefsSaving(false);
    }
  };

  return (
    <IntegratedAccountLayout
      title="Notifications & Preferences"
      subtitle="Updates on your admission applications, payment verification, and notification channel settings."
    >
      {loadError && (
        <div
          className="sp-notice-banner sp-notice-banner--err"
          role="alert"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}
        >
          <span>{loadError}</span>
          <button
            type="button"
            className="st-btn-outline"
            style={{ padding: '6px 14px', fontSize: '12.5px' }}
            onClick={() => setReloadNonce((n) => n + 1)}
          >
            Retry
          </button>
        </div>
      )}
      {isApiSession && (
        <section className="sp-card-box" style={{ marginBottom: '20px', display: 'grid', gap: '12px' }}>
          <div>
            <h2 className="sp-h3" style={{ margin: 0 }}>Notification Preference Centre</h2>
            <p style={{ margin: '4px 0 0', fontSize: '13.5px', color: 'var(--sp-muted)' }}>
              Choose how you receive updates. Mandatory security, payment receipt, and admission decision notices remain active so critical milestones are never missed.
              {prefs && !prefs.smtpConfigured ? ' (Email transport/SMTP is not configured in this environment yet; email preferences are stored for when delivery is enabled.)' : ''}
            </p>
          </div>

          {prefsError && <div className="sp-notice-banner sp-notice-banner--err" role="alert">{prefsError}</div>}
          {prefsNotice && <div className="sp-notice-banner sp-notice-banner--ok" role="status">{prefsNotice}</div>}

          {prefsLoading ? (
            <p style={{ margin: 0, fontSize: '13.5px' }}>Loading preferences...</p>
          ) : prefs ? (
            <form onSubmit={handleSavePrefs} style={{ display: 'grid', gap: '10px', fontSize: '13.5px' }}>
              {[
                { key: 'appProgress', label: 'Application Progress Updates', desc: 'Draft reminders, submission confirmation, and review stage updates.', mandatoryInApp: false },
                { key: 'docRequests', label: 'Document Verification & Re-upload Requests', desc: 'Alerts when a document is verified, rejected, or requires replacement.', mandatoryInApp: false },
                { key: 'decisions', label: 'Admission Decisions', desc: 'Approval or outcome decisions (in-platform notice is mandatory).', mandatoryInApp: true },
                { key: 'enrolments', label: 'Enrolment Confirmations', desc: 'Enrolment confirmation and intake onboarding notices.', mandatoryInApp: false },
                { key: 'announcements', label: 'Optional Programme Announcements', desc: 'New intakes, deadlines, and programme updates.', mandatoryInApp: false },
              ].map((row) => (
                <div
                  key={row.key}
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    gap: '10px',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    border: '1px solid var(--sp-border)',
                  }}
                >
                  <div style={{ flex: '1 1 260px' }}>
                    <strong>{row.label}</strong>
                    <div style={{ fontSize: '12.5px', color: 'var(--sp-muted)' }}>{row.desc}</div>
                  </div>
                  <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <input
                        type="checkbox"
                        checked={Boolean(prefs[`${row.key}InApp`])}
                        disabled={row.mandatoryInApp}
                        onChange={(e) => setPrefs((p) => ({ ...p, [`${row.key}InApp`]: e.target.checked }))}
                      />
                      In-App{row.mandatoryInApp ? ' (Required)' : ''}
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <input
                        type="checkbox"
                        checked={Boolean(prefs[`${row.key}Email`])}
                        onChange={(e) => setPrefs((p) => ({ ...p, [`${row.key}Email`]: e.target.checked }))}
                      />
                      Email
                    </label>
                  </div>
                </div>
              ))}
              <div style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--sp-border)', background: 'var(--sp-bg)', fontSize: '12.5px', color: 'var(--sp-muted)' }}>
                <strong>Mandatory Notices (Always Enabled):</strong> Payment verification, official receipt issuance, and account security alerts cannot be disabled.
              </div>
              <div>
                <button type="submit" disabled={prefsSaving} className="sp-p-btn sp-p-btn--primary sp-p-btn--sm">
                  {prefsSaving ? 'Saving Preferences...' : 'Save Preferences'}
                </button>
              </div>
            </form>
          ) : null}
        </section>
      )}
      {loading ? (
        <div className="sp-card-box">Loading notifications...</div>
      ) : notifications.length === 0 ? (
        <div className="sp-card-box">
          <p style={{ margin: 0 }}>
            No notifications yet. Application and payment updates will appear here.
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '12px' }}>
          {notifications.map((n) => (
            <article
              key={n.id}
              className="sp-card-box"
              style={{
                background: n.read ? 'var(--sp-surface)' : 'var(--sp-chip)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                <h2 className="sp-h3" style={{ margin: 0, fontSize: '16px' }}>
                  {n.title}
                </h2>
                <span style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>
                  {new Date(n.createdAt).toLocaleString()}
                </span>
              </div>
              <p style={{ fontSize: '14px', color: 'var(--sp-muted)', margin: '8px 0 0' }}>
                {n.message}
              </p>
              {!n.read && (
                <div className="sp-btn-row" style={{ marginTop: '12px' }}>
                  <button
                    type="button"
                    className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                    onClick={() => handleMarkRead(n.id)}
                  >
                    Mark as read
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </IntegratedAccountLayout>
  );
}

function CandidateApplicationDocsPanel({ application, onUploaded }) {
  const [category, setCategory] = useState('academic');
  const [docType, setDocType] = useState('');
  const [replacesId, setReplacesId] = useState('');
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const docs = application.documents || [];
  const canUpload = ['draft', 'submitted', 'under_review', 'more_info_required'].includes(application.status);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file || uploading) return;
    setUploading(true);
    setErr('');
    setMsg('');
    try {
      await uploadApplicationDocumentApi({
        applicationId: application.id,
        category,
        docType,
        file,
        replacesDocumentId: replacesId,
      });
      setMsg(replacesId ? 'Replacement document uploaded (previous version preserved).' : 'Document uploaded securely.');
      setFile(null);
      setDocType('');
      setReplacesId('');
      if (onUploaded) onUploaded();
    } catch (error) {
      setErr(error?.message || 'Unable to upload document.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div style={{ marginTop: '14px', padding: '12px 14px', borderRadius: '12px', border: '1px solid var(--sp-border)', display: 'grid', gap: '10px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
        <strong style={{ fontSize: '13px' }}>Application Documents &amp; Version History ({docs.length})</strong>
        <small style={{ color: 'var(--sp-muted)' }}>Allowed: PDF, JPG, PNG up to 5 MB</small>
      </div>

      {err && <div className="sp-notice-banner sp-notice-banner--err" role="alert">{err}</div>}
      {msg && <div className="sp-notice-banner sp-notice-banner--ok" role="status">{msg}</div>}

      {docs.length === 0 ? (
        <p style={{ margin: 0, fontSize: '13px', color: 'var(--sp-muted)' }}>
          No documents uploaded yet. Upload your Photo ID and Degree Transcript below.
        </p>
      ) : (
        <div style={{ display: 'grid', gap: '8px' }}>
          {docs.map((d) => {
            const needsReplace =
              d.verifiedStatus === 'rejected' ||
              d.verifiedStatus === 'reupload_requested' ||
              d.verifiedStatus === 'reupload_required';
            return (
              <div
                key={d.id}
                style={{
                  padding: '8px 10px',
                  borderRadius: '10px',
                  background: d.isCurrent === false ? 'var(--sp-bg)' : 'var(--sp-surface)',
                  border: '1px solid var(--sp-border)',
                  opacity: d.isCurrent === false ? 0.72 : 1,
                  fontSize: '12.5px',
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  gap: '8px',
                  alignItems: 'center',
                }}
              >
                <div>
                  <strong>{d.type}</strong> · {d.fileName} ({d.fileSize || '—'}) ·{' '}
                  <span>v{d.versionNo || 1}{d.isCurrent === false ? ' (Superseded)' : ''}</span>
                  {d.rejectionReason && (
                    <div style={{ color: 'var(--sp-err-ink, #b91c1c)', marginTop: '2px' }}>
                      Reason: {d.rejectionReason}
                    </div>
                  )}
                </div>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <span className={`sp-status-pill sp-status-pill--${d.verifiedStatus === 'verified' || d.verifiedStatus === 'accepted' ? 'approved' : needsReplace ? 'rejected' : 'pending'}`}>
                    {d.verifiedStatus}
                  </span>
                  {d.hasStoredFile && (
                    <a
                      href={getDocumentDownloadUrl(d.id)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                    >
                      View File
                    </a>
                  )}
                  {canUpload && d.isCurrent !== false && needsReplace && (
                    <button
                      type="button"
                      className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                      onClick={() => {
                        setReplacesId(d.id);
                        setCategory(d.category || 'academic');
                        setDocType(d.type || '');
                      }}
                    >
                      Replace
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {canUpload && (
        <form onSubmit={handleUpload} style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'flex-end', borderTop: '1px dashed var(--sp-border)', paddingTop: '10px' }}>
          <div className="sp-field" style={{ minWidth: '170px' }}>
            <label htmlFor={`doc-cat-${application.id}`}>Category</label>
            <select id={`doc-cat-${application.id}`} value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="identity">Government Photo ID</option>
              <option value="academic">Degree &amp; Transcripts</option>
              <option value="experience">CV &amp; Experience</option>
              <option value="supporting">Supporting Document</option>
            </select>
          </div>
          <div className="sp-field" style={{ minWidth: '160px' }}>
            <label htmlFor={`doc-type-${application.id}`}>Document Label</label>
            <input
              id={`doc-type-${application.id}`}
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              placeholder="e.g. Final Transcript"
            />
          </div>
          <div className="sp-field" style={{ flex: '1 1 200px' }}>
            <label htmlFor={`doc-file-${application.id}`}>
              {replacesId ? 'Select Replacement File *' : 'Select PDF / JPG / PNG *'}
            </label>
            <input
              id={`doc-file-${application.id}`}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
              required
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </div>
          <div className="sp-btn-row" style={{ marginTop: 0 }}>
            <button type="submit" disabled={uploading || !file} className="sp-p-btn sp-p-btn--primary sp-p-btn--sm">
              {uploading ? 'Uploading...' : replacesId ? 'Upload Replacement' : 'Upload Document'}
            </button>
            {replacesId && (
              <button
                type="button"
                className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                onClick={() => setReplacesId('')}
              >
                Cancel Replace
              </button>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
