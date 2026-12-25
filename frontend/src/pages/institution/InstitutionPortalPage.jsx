import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import PortalLayout from '../../components/portal/PortalLayout';
import { usePlatform } from '../../context/PlatformContext';
import {
  fetchApplicationDocumentsApi,
  fetchInstitutionApplicationsApi,
  fetchInstitutionEnrollmentDetailApi,
  fetchInstitutionEnrollmentsApi,
  fetchInstitutionOfferingsApi,
  fetchInstitutionOnboardingApi,
  fetchInstitutionOverviewApi,
  fetchNotificationsApi,
  getDocumentDownloadUrl,
  markNotificationReadApi,
  postInstitutionOnboardingActionApi,
  registerInstitutionOnboardingApi,
  submitInstitutionRecommendationApi,
  updateInstitutionOfferingRequirementsApi,
  uploadInstitutionDocumentApi,
} from '../../api/backendApi';
import { AdminSecuritySection } from '../../components/admin/AdminSecuritySection';
import { AdminProgrammesSection } from '../../components/admin/AdminProgrammesSection';

const PAGE_LIMIT = 15;

export function InstitutionPortalPage() {
  const { user, refreshAccountSummary } = usePlatform();
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState(() => searchParams.get('tab') || 'dashboard'); // 'dashboard' | 'institution' | 'offerings' | 'candidates' | 'by_course' | 'by_intake' | 'notifications' | 'account'

  useEffect(() => {
    const requestedTab = searchParams.get('tab');
    if (requestedTab) {
      setTab(requestedTab);
    }
  }, [searchParams]);

  const [overview, setOverview] = useState(null);
  const [offerings, setOfferings] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [onboarding, setOnboarding] = useState(null);
  const [onboardingLoading, setOnboardingLoading] = useState(false);
  const [docType, setDocType] = useState('incorporation_registration');
  const [docFile, setDocFile] = useState(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);

  // Enrolled candidates server-side filtered & paginated state
  const [enrollmentsState, setEnrollmentsState] = useState({
    enrollments: [],
    total: 0,
    page: 1,
    totalPages: 1,
    filters: { courses: [], intakes: [] },
  });
  const [candSearch, setCandSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('all');
  const [intakeFilter, setIntakeFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [candidateDocs, setCandidateDocs] = useState([]);
  const [candidateDocsLoading, setCandidateDocsLoading] = useState(false);

  const [loading, setLoading] = useState(true);
  const [candLoading, setCandLoading] = useState(false);
  const [instApps, setInstApps] = useState([]);
  const [instAppsLoading, setInstAppsLoading] = useState(false);
  const [instAppStatusFilter, setInstAppStatusFilter] = useState('all');
  const [instAppCourseFilter, setInstAppCourseFilter] = useState('all');
  const [instAppDateFrom, setInstAppDateFrom] = useState('');
  const [instAppDateTo, setInstAppDateTo] = useState('');
  const [instAppSort, setInstAppSort] = useState('newest');
  const [instAppPage, setInstAppPage] = useState(1);
  const [instAppTotalPages, setInstAppTotalPages] = useState(1);
  const [instAppTotal, setInstAppTotal] = useState(0);
  const [instAppProgrammeOptions, setInstAppProgrammeOptions] = useState([]);
  const [instAppSearch, setInstAppSearch] = useState('');
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    officialEmail: '',
    officialPhone: '',
    websiteUrl: '',
    address: '',
    description: '',
    registrationNumber: '',
    authorizedRepName: '',
    authorizedRepEmail: '',
    authorizedRepPhone: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [replacesDocId, setReplacesDocId] = useState('');
  const [appRecNotes, setAppRecNotes] = useState({});
  const [appBusyId, setAppBusyId] = useState('');
  const [expandedAppId, setExpandedAppId] = useState(null);
  const [editingOffering, setEditingOffering] = useState(null);
  const [reqForm, setReqForm] = useState({
    eligibilityQualification: '',
    minMarksRequirement: '',
    workExperienceRequirement: '',
    requiredDocsText: '',
  });
  const [reqSaving, setReqSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadBaseData = useCallback(async () => {
    setError('');
    try {
      const [ovRes, offRes, notifRes] = await Promise.all([
        fetchInstitutionOverviewApi(),
        fetchInstitutionOfferingsApi(),
        fetchNotificationsApi().catch(() => []),
      ]);
      setOverview(ovRes);
      setOfferings(offRes?.offerings || []);
      setNotifications(Array.isArray(notifRes) ? notifRes : []);
    } catch (err) {
      setError(err?.message || 'Unable to load institution workspace.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadCandidates = useCallback(
    async (opts = {}) => {
      setCandLoading(true);
      try {
        const res = await fetchInstitutionEnrollmentsApi({
          q: opts.q ?? candSearch,
          courseSlug: opts.courseSlug ?? courseFilter,
          intakeLabel: opts.intakeLabel ?? intakeFilter,
          page: opts.page ?? page,
          limit: PAGE_LIMIT,
        });
        setEnrollmentsState({
          enrollments: res?.enrollments || [],
          total: res?.total ?? 0,
          page: res?.page ?? 1,
          totalPages: res?.totalPages ?? 1,
          filters: res?.filters || { courses: [], intakes: [] },
        });
      } catch (err) {
        setError(err?.message || 'Unable to load enrolled candidates.');
      } finally {
        setCandLoading(false);
      }
    },
    [candSearch, courseFilter, intakeFilter, page]
  );

  const loadOnboarding = useCallback(async () => {
    setOnboardingLoading(true);
    try {
      const res = await fetchInstitutionOnboardingApi();
      const ob = res?.onboarding || null;
      setOnboarding(ob);
      if (ob) {
        setProfileForm({
          officialEmail: ob.officialEmail || '',
          officialPhone: ob.officialPhone || '',
          websiteUrl: ob.websiteUrl || '',
          address: ob.address || '',
          description: ob.description || '',
          registrationNumber: ob.registrationNumber || '',
          authorizedRepName: ob.authorizedRepName || '',
          authorizedRepEmail: ob.authorizedRepEmail || '',
          authorizedRepPhone: ob.authorizedRepPhone || '',
        });
      }
    } catch (err) {
      setError(err?.message || 'Unable to load onboarding state.');
    } finally {
      setOnboardingLoading(false);
    }
  }, []);

  const loadInstitutionApps = useCallback(async () => {
    setInstAppsLoading(true);
    try {
      const res = await fetchInstitutionApplicationsApi({
        status: instAppStatusFilter !== 'all' ? instAppStatusFilter : undefined,
        courseSlug: instAppCourseFilter !== 'all' ? instAppCourseFilter : undefined,
        dateFrom: instAppDateFrom || undefined,
        dateTo: instAppDateTo || undefined,
        sort: instAppSort,
        q: instAppSearch.trim() || undefined,
        page: instAppPage,
        limit: 15,
      });
      setInstApps(res?.applications || []);
      setInstAppTotal(res?.total ?? (res?.applications || []).length);
      setInstAppTotalPages(res?.totalPages ?? 1);
      if (Array.isArray(res?.filters?.programmes)) {
        setInstAppProgrammeOptions(res.filters.programmes);
      }
    } catch (err) {
      setError(err?.message || 'Unable to load institution applications.');
    } finally {
      setInstAppsLoading(false);
    }
  }, [instAppStatusFilter, instAppCourseFilter, instAppDateFrom, instAppDateTo, instAppSort, instAppSearch, instAppPage]);

  useEffect(() => {
    loadBaseData();
  }, [loadBaseData]);

  useEffect(() => {
    if (tab === 'applications') {
      loadInstitutionApps();
    } else if (tab === 'onboarding' || tab === 'institution') {
      loadOnboarding();
    }
  }, [tab, loadInstitutionApps, loadOnboarding]);

  const handleSubmitRecommendation = async (app, recommendation) => {
    setError('');
    setNotice('');
    setAppBusyId(app.id);
    try {
      await submitInstitutionRecommendationApi({
        applicationId: app.id,
        recommendation,
        note: (appRecNotes[app.id] || '').trim(),
      });
      setAppRecNotes((p) => ({ ...p, [app.id]: '' }));
      setNotice(`Recommendation (${recommendation.replace(/_/g, ' ')}) recorded for ${app.referenceId}.`);
      await loadInstitutionApps();
    } catch (err) {
      setError(err?.message || 'Unable to submit recommendation.');
    } finally {
      setAppBusyId('');
    }
  };

  useEffect(() => {
    if (['candidates', 'by_course', 'by_intake'].includes(tab)) {
      loadCandidates();
    }
  }, [tab, loadCandidates]);

  const handleInspectCandidate = async (enrId) => {
    setError('');
    setCandidateDocs([]);
    try {
      const res = await fetchInstitutionEnrollmentDetailApi(enrId);
      const enr = res?.enrollment || null;
      setSelectedCandidate(enr);
      if (enr?.applicationId) {
        setCandidateDocsLoading(true);
        try {
          const docRes = await fetchApplicationDocumentsApi(enr.applicationId);
          setCandidateDocs(docRes?.documents || []);
        } catch {
          setCandidateDocs([]);
        } finally {
          setCandidateDocsLoading(false);
        }
      }
    } catch (err) {
      setError(err?.message || 'Unable to load candidate academic record.');
    }
  };

  const handleOpenReqEditor = (off) => {
    setError('');
    setNotice('');
    setEditingOffering(off);
    const docsLines = Array.isArray(off.requiredDocuments)
      ? off.requiredDocuments.map((d) => `${d.category || 'supporting'}|${d.mandatory ? 'required' : 'optional'}|${d.label}`).join('\n')
      : '';
    setReqForm({
      eligibilityQualification: off.eligibilityQualification || '',
      minMarksRequirement: off.minMarksRequirement || '',
      workExperienceRequirement: off.workExperienceRequirement || '',
      requiredDocsText: docsLines,
    });
  };

  const handleSaveRequirements = async (e) => {
    e.preventDefault();
    if (!editingOffering || reqSaving) return;
    setError('');
    setNotice('');
    setReqSaving(true);
    try {
      const parsedDocs = reqForm.requiredDocsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const parts = line.split('|').map((s) => s.trim());
          if (parts.length >= 3) {
            return { category: parts[0], mandatory: parts[1].toLowerCase() === 'required', label: parts.slice(2).join(' ') };
          }
          return { category: 'supporting', mandatory: true, label: line };
        });

      await updateInstitutionOfferingRequirementsApi({
        offeringId: editingOffering.id,
        eligibilityQualification: reqForm.eligibilityQualification.trim(),
        minMarksRequirement: reqForm.minMarksRequirement.trim(),
        workExperienceRequirement: reqForm.workExperienceRequirement.trim(),
        requiredDocuments: parsedDocs.length > 0 ? parsedDocs : null,
      });
      setNotice(`Admission requirements updated for ${editingOffering.offeringCode}.`);
      setEditingOffering(null);
      await loadBaseData();
    } catch (err) {
      setError(err?.message || 'Unable to update admission requirements.');
    } finally {
      setReqSaving(false);
    }
  };

  const handleMarkNotificationRead = async (notifId) => {
    try {
      await markNotificationReadApi(notifId);
      setNotifications((prev) =>
        prev.map((n) => (n.id === notifId ? { ...n, read: true } : n))
      );
      if (refreshAccountSummary) {
        await refreshAccountSummary();
      }
    } catch (err) {
      setError(err?.message || 'Unable to update notification.');
    }
  };

  const institution = overview?.institution || user?.assignedInstitution || {};
  const metrics = overview?.metrics || {};
  const courseStats = overview?.enrolmentReportByCourse || [];
  const intakeStats = overview?.enrolmentReportByIntake || [];
  const recentEnrolments = overview?.recentConfirmedEnrolments || [];
  const unreadNotifCount = notifications.filter((n) => !n.read).length;

  const navItems = [
    {
      id: 'dashboard',
      label: 'Overview',
      active: tab === 'dashboard',
      onClick: () => setTab('dashboard'),
    },
    {
      id: 'institution',
      label: 'University Profile',
      active: tab === 'institution',
      onClick: () => setTab('institution'),
    },
    {
      id: 'onboarding',
      label: 'Onboarding & Verification',
      active: tab === 'onboarding',
      badge: metrics.documentsPending > 0 ? metrics.documentsPending : null,
      onClick: () => setTab('onboarding'),
    },
    {
      id: 'programmes',
      label: 'My Programmes',
      active: tab === 'programmes',
      badge: metrics.totalProgrammes ?? null,
      onClick: () => setTab('programmes'),
    },
    {
      id: 'submissions',
      label: 'Programme Submissions',
      active: tab === 'submissions' || tab === 'offerings',
      badge: metrics.programmesAwaitingApproval > 0 ? metrics.programmesAwaitingApproval : null,
      onClick: () => setTab('submissions'),
    },
    {
      id: 'applications',
      label: 'Candidate Applications',
      active: tab === 'applications',
      badge: metrics.pendingApplications > 0 ? metrics.pendingApplications : (instAppTotal > 0 ? instAppTotal : undefined),
      onClick: () => setTab('applications'),
    },
    {
      id: 'candidates',
      label: 'Enrolled Candidates',
      active: tab === 'candidates' || tab === 'by_course' || tab === 'by_intake',
      badge: metrics.confirmedEnrolments ?? 0,
      onClick: () => setTab('candidates'),
    },
    {
      id: 'notifications',
      label: 'Notifications',
      active: tab === 'notifications',
      badge: unreadNotifCount > 0 ? unreadNotifCount : null,
      onClick: () => setTab('notifications'),
    },
    {
      id: 'account',
      label: 'Account Security',
      active: tab === 'account',
      onClick: () => setTab('account'),
    },
  ];

  const renderCandidatesTable = (rows) => (
    <div className="sp-card-box sp-table-wrap">
      {candLoading ? (
        <p style={{ margin: 0 }}>Loading confirmed enrolled candidates...</p>
      ) : rows.length === 0 ? (
        <p style={{ margin: 0, color: 'var(--sp-muted)' }}>
          No confirmed enrolled candidates match the current filter for {institution.name || 'your institution'}.
        </p>
      ) : (
        <table className="sp-table">
          <thead>
            <tr>
              <th>Candidate</th>
              <th>Candidate &amp; Enrolment Ref</th>
              <th>Programme &amp; Course</th>
              <th>Intake &amp; Mode</th>
              <th>Enrolment Date</th>
              <th>Status</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((enr) => (
              <tr key={enr.id}>
                <td>
                  <div style={{ fontWeight: 700 }}>{enr.candidateName}</div>
                  <small style={{ color: 'var(--sp-muted)' }}>{enr.candidateEmail}</small>
                </td>
                <td>
                  <div style={{ fontWeight: 700 }}>{enr.enrollmentNumber}</div>
                  <small style={{ color: 'var(--sp-muted)' }}>
                    Ref: {enr.candidateId} · App: {enr.applicationRef}
                  </small>
                </td>
                <td>
                  <div>{enr.courseTitle}</div>
                  <small style={{ color: 'var(--sp-muted)' }}>
                    {enr.programmeName || 'Postgraduate Programme'} ({enr.offeringCode})
                  </small>
                </td>
                <td>
                  <div>{enr.intakeLabel || '—'}</div>
                  <small style={{ color: 'var(--sp-muted)', textTransform: 'capitalize' }}>
                    {enr.studyMode || 'online'}
                  </small>
                </td>
                <td>{new Date(enr.enrolledAt).toLocaleDateString()}</td>
                <td>
                  <span className="sp-status-pill sp-status-pill--enrolled">{enr.status}</span>
                </td>
                <td>
                  <button
                    type="button"
                    className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                    onClick={() => handleInspectCandidate(enr.id)}
                  >
                    Inspect
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {enrollmentsState.totalPages > 1 && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
            marginTop: '14px',
            flexWrap: 'wrap',
          }}
        >
          <small style={{ color: 'var(--sp-muted)' }}>
            Showing page {enrollmentsState.page} of {enrollmentsState.totalPages} ({enrollmentsState.total} confirmed enrolments)
          </small>
          <div className="sp-btn-row" style={{ marginTop: 0 }}>
            <button
              type="button"
              disabled={enrollmentsState.page <= 1}
              className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </button>
            <button
              type="button"
              disabled={enrollmentsState.page >= enrollmentsState.totalPages}
              className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <PortalLayout
      title={institution.name ? `${institution.name} Portal` : 'Institution Administration Portal'}
      subtitle="Academic oversight for your assigned institution's programme offerings and confirmed enrolled candidates."
      navItems={navItems}
      showCurrency={false}
      variant="admin-glass"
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
            className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
            onClick={() => {
              setError('');
              loadBaseData();
            }}
          >
            Retry
          </button>
        </div>
      )}
      {notice && (
        <div className="sp-notice-banner sp-notice-banner--ok" role="status">
          {notice}
        </div>
      )}

      {loading ? (
        <div className="sp-card-box">Loading institution portal...</div>
      ) : (
        <>
          {tab === 'dashboard' && (
            <div style={{ display: 'grid', gap: '20px' }}>
              <section className="sp-card-box" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px', alignItems: 'center' }}>
                <div>
                  <span className="sp-badge-pill">Assigned Institution Workspace</span>
                  <h2 className="sp-h3" style={{ margin: '4px 0 4px' }}>{institution.name || 'Assigned University'}</h2>
                  <div style={{ fontSize: '13.5px', color: 'var(--sp-muted)' }}>
                    {institution.country || 'India'} · Partnership: {institution.partnershipStatus || 'active'} ·{' '}
                    Role: {institution.title || 'Institution Administrator'}
                  </div>
                </div>
                <button
                  type="button"
                  className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                  onClick={() => setTab('institution')}
                >
                  View Institution Profile
                </button>
              </section>

              <div className="sp-admin-kpi-grid">
                <button
                  type="button"
                  className="sp-admin-kpi-card"
                  onClick={() => setTab('institution')}
                >
                  <div className="sp-admin-kpi-top">
                    <span className="sp-admin-kpi-label">University Profile Completion</span>
                  </div>
                  <div className="sp-admin-kpi-value">
                    {metrics.profileCompletionPct ?? overview?.onboarding?.completionPct ?? 0}%
                  </div>
                  <div className="sp-admin-kpi-foot">
                    <span>Stage: {String(overview?.onboarding?.stage || 'registration_received').replace(/_/g, ' ')}</span>
                  </div>
                </button>

                <button
                  type="button"
                  className="sp-admin-kpi-card"
                  onClick={() => setTab('onboarding')}
                >
                  <div className="sp-admin-kpi-top">
                    <span className="sp-admin-kpi-label">Verification &amp; Docs Pending</span>
                  </div>
                  <div className="sp-admin-kpi-value">
                    {metrics.documentsPending ?? 0}
                  </div>
                  <div className="sp-admin-kpi-foot">
                    <span>Partnership: {overview?.onboarding?.partnershipStatus || institution.partnershipStatus || 'provisional'}</span>
                  </div>
                </button>

                <button
                  type="button"
                  className="sp-admin-kpi-card"
                  onClick={() => setTab('programmes')}
                >
                  <div className="sp-admin-kpi-top">
                    <span className="sp-admin-kpi-label">Published Programmes</span>
                  </div>
                  <div className="sp-admin-kpi-value">
                    {metrics.publishedProgrammes ?? 0}
                  </div>
                  <div className="sp-admin-kpi-foot">
                    <span>{metrics.totalProgrammes ?? 0} total programmes</span>
                  </div>
                </button>

                <button
                  type="button"
                  className="sp-admin-kpi-card"
                  onClick={() => setTab('submissions')}
                >
                  <div className="sp-admin-kpi-top">
                    <span className="sp-admin-kpi-label">Programmes Awaiting Approval</span>
                  </div>
                  <div className="sp-admin-kpi-value">
                    {metrics.programmesAwaitingApproval ?? 0}
                  </div>
                  <div className="sp-admin-kpi-foot">
                    <span>{metrics.rejectedProgrammes ?? 0} rejected / needs correction</span>
                  </div>
                </button>

                <button
                  type="button"
                  className="sp-admin-kpi-card"
                  onClick={() => setTab('applications')}
                >
                  <div className="sp-admin-kpi-top">
                    <span className="sp-admin-kpi-label">Candidate Applications</span>
                  </div>
                  <div className="sp-admin-kpi-value">
                    {metrics.totalApplications ?? 0}
                  </div>
                  <div className="sp-admin-kpi-foot">
                    <span>{metrics.pendingApplications ?? 0} awaiting review · {metrics.recommendedApplications ?? 0} recommended</span>
                  </div>
                </button>

                <button
                  type="button"
                  className="sp-admin-kpi-card"
                  onClick={() => setTab('candidates')}
                >
                  <div className="sp-admin-kpi-top">
                    <span className="sp-admin-kpi-label">Enrolled Candidates</span>
                  </div>
                  <div className="sp-admin-kpi-value">
                    {metrics.confirmedEnrolments ?? 0}
                  </div>
                  <div className="sp-admin-kpi-foot">
                    <span>{metrics.activeOfferings ?? 0} active offerings</span>
                  </div>
                </button>
              </div>

              {(overview?.recentActivity || []).length > 0 && (
                <section className="sp-card-box" style={{ display: 'grid', gap: '10px' }}>
                  <h2 className="sp-h3" style={{ margin: 0 }}>Recent Institution Activity</h2>
                  <div style={{ display: 'grid', gap: '8px' }}>
                    {overview.recentActivity.map((act, idx) => (
                      <div
                        key={`act-${idx}`}
                        style={{
                          padding: '10px 12px',
                          borderRadius: '10px',
                          border: '1px solid var(--sp-border)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '10px',
                          flexWrap: 'wrap',
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '13.5px' }}>{act.title}</div>
                          <small style={{ color: 'var(--sp-muted)' }}>{act.detail}</small>
                        </div>
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                          <small style={{ color: 'var(--sp-muted)' }}>{new Date(act.timestamp).toLocaleDateString()}</small>
                          {act.tab && (
                            <button
                              type="button"
                              className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                              onClick={() => setTab(act.tab)}
                            >
                              Open
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <div className="sp-grid-2">
                <section className="sp-card-box">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <h2 className="sp-h3" style={{ margin: 0 }}>Course-wise Enrolment Counts</h2>
                    <button
                      type="button"
                      className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                      onClick={() => setTab('by_course')}
                    >
                      View Lists
                    </button>
                  </div>
                  {courseStats.length === 0 ? (
                    <p style={{ margin: 0, color: 'var(--sp-muted)', fontSize: '13.5px' }}>No courses configured.</p>
                  ) : (
                    <div style={{ display: 'grid', gap: '8px' }}>
                      {courseStats.map((c) => (
                        <div
                          key={c.courseSlug}
                          style={{
                            padding: '10px 12px',
                            borderRadius: '12px',
                            border: '1px solid var(--sp-border)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '10px',
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '13.5px' }}>{c.courseTitle}</div>
                            <small style={{ color: 'var(--sp-muted)' }}>
                              {c.programmeName} · {c.activeOfferings} active offering(s)
                            </small>
                          </div>
                          <span className="sp-badge-pill" style={{ marginBottom: 0 }}>
                            {c.confirmedEnrolments} enrolled
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section className="sp-card-box">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <h2 className="sp-h3" style={{ margin: 0 }}>Intake-wise Enrolment Counts</h2>
                    <button
                      type="button"
                      className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                      onClick={() => setTab('by_intake')}
                    >
                      View Lists
                    </button>
                  </div>
                  {intakeStats.length === 0 ? (
                    <p style={{ margin: 0, color: 'var(--sp-muted)', fontSize: '13.5px' }}>No intakes configured.</p>
                  ) : (
                    <div style={{ display: 'grid', gap: '8px' }}>
                      {intakeStats.map((item) => (
                        <div
                          key={item.intakeLabel}
                          style={{
                            padding: '10px 12px',
                            borderRadius: '12px',
                            border: '1px solid var(--sp-border)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '10px',
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '13.5px' }}>{item.intakeLabel}</div>
                            <small style={{ color: 'var(--sp-muted)' }}>
                              {item.activeOfferings} active offering(s)
                            </small>
                          </div>
                          <span className="sp-badge-pill" style={{ marginBottom: 0 }}>
                            {item.confirmedEnrolments} enrolled
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>

              <section className="sp-card-box sp-table-wrap">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <h2 className="sp-h3" style={{ margin: 0 }}>Recent Confirmed Enrolments</h2>
                  <button
                    type="button"
                    className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                    onClick={() => setTab('candidates')}
                  >
                    All Candidates
                  </button>
                </div>
                {recentEnrolments.length === 0 ? (
                  <p style={{ margin: 0, color: 'var(--sp-muted)', fontSize: '13.5px' }}>
                    No confirmed enrolments recorded for {institution.name || 'this institution'} yet.
                  </p>
                ) : (
                  <table className="sp-table">
                    <thead>
                      <tr>
                        <th>Candidate</th>
                        <th>Enrolment #</th>
                        <th>Course &amp; Intake</th>
                        <th>Enrolment Date</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentEnrolments.map((enr) => (
                        <tr key={enr.id}>
                          <td>
                            <div style={{ fontWeight: 700 }}>{enr.candidateName}</div>
                            <small style={{ color: 'var(--sp-muted)' }}>{enr.candidateId}</small>
                          </td>
                          <td style={{ fontWeight: 700 }}>{enr.enrollmentNumber}</td>
                          <td>
                            <div>{enr.courseTitle}</div>
                            <small style={{ color: 'var(--sp-muted)' }}>{enr.intakeLabel}</small>
                          </td>
                          <td>{new Date(enr.enrolledAt).toLocaleDateString()}</td>
                          <td>
                            <span className="sp-status-pill sp-status-pill--enrolled">{enr.status}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </section>
            </div>
          )}

          {tab === 'institution' && (() => {
            const missingInstFields = [
              !(onboarding?.officialEmail || institution.officialEmail) && 'Official Email',
              !(onboarding?.officialPhone || institution.officialPhone) && 'Official Phone',
              !(onboarding?.websiteUrl || institution.websiteUrl) && 'Website URL',
              (!(onboarding?.address || institution.address) || (onboarding?.address || institution.address) === 'Partner Campus') && 'Physical Address',
            ].filter(Boolean);
            return (
            <section className="sp-card-box" style={{ display: 'grid', gap: '16px' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                <div>
                  <span className="sp-badge-pill">University Profile</span>
                  <h2 className="sp-h3" style={{ margin: '6px 0 4px' }}>{institution.name || '—'}</h2>
                  <small style={{ color: 'var(--sp-muted)' }}>
                    Institution ID: {institution.universityId || '—'} · Country: {institution.country || '—'} · Verified identity fields are managed by Super Admin.
                  </small>
                </div>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <span className={`sp-status-pill sp-status-pill--${missingInstFields.length === 0 ? 'approved' : 'more_info_required'}`}>
                    Completion {metrics.profileCompletionPct ?? 0}% {missingInstFields.length > 0 ? `· Missing: ${missingInstFields.join(', ')}` : ''}
                  </span>
                  <button
                    type="button"
                    className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                    onClick={() => setEditingProfile((p) => !p)}
                  >
                    {editingProfile ? 'Cancel Edit' : 'Edit Permitted Fields'}
                  </button>
                </div>
              </div>

              {onboarding?.onboardingRemarks && (
                <div className="sp-alert sp-alert--info" style={{ margin: 0 }}>
                  <strong>Super Admin Review Comments:</strong> {onboarding.onboardingRemarks}
                </div>
              )}

              {editingProfile ? (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setSavingProfile(true);
                    setError('');
                    setNotice('');
                    try {
                      const res = await postInstitutionOnboardingActionApi({
                        action: 'update_profile',
                        ...profileForm,
                      });
                      setOnboarding(res?.onboarding || null);
                      setEditingProfile(false);
                      setNotice('University profile updated.');
                      await loadBaseData();
                    } catch (err) {
                      setError(err?.message || 'Unable to update university profile.');
                    } finally {
                      setSavingProfile(false);
                    }
                  }}
                  style={{ display: 'grid', gap: '12px', padding: '14px', borderRadius: '12px', border: '1px solid var(--sp-border)' }}
                >
                  <div className="sp-grid-2">
                    <div className="sp-field">
                      <label htmlFor="prof-email">Official Email</label>
                      <input id="prof-email" type="email" value={profileForm.officialEmail} onChange={(e) => setProfileForm((p) => ({ ...p, officialEmail: e.target.value }))} />
                    </div>
                    <div className="sp-field">
                      <label htmlFor="prof-phone">Official Phone</label>
                      <input id="prof-phone" value={profileForm.officialPhone} onChange={(e) => setProfileForm((p) => ({ ...p, officialPhone: e.target.value }))} />
                    </div>
                    <div className="sp-field">
                      <label htmlFor="prof-web">Website URL</label>
                      <input id="prof-web" value={profileForm.websiteUrl} onChange={(e) => setProfileForm((p) => ({ ...p, websiteUrl: e.target.value }))} />
                    </div>
                    <div className="sp-field">
                      <label htmlFor="prof-reg">Registration / Charter Number</label>
                      <input id="prof-reg" value={profileForm.registrationNumber} onChange={(e) => setProfileForm((p) => ({ ...p, registrationNumber: e.target.value }))} />
                    </div>
                    <div className="sp-field">
                      <label htmlFor="prof-addr">Physical Address</label>
                      <input id="prof-addr" value={profileForm.address} onChange={(e) => setProfileForm((p) => ({ ...p, address: e.target.value }))} />
                    </div>
                    <div className="sp-field">
                      <label htmlFor="prof-rep-name">Authorized Representative Name</label>
                      <input id="prof-rep-name" value={profileForm.authorizedRepName} onChange={(e) => setProfileForm((p) => ({ ...p, authorizedRepName: e.target.value }))} />
                    </div>
                    <div className="sp-field">
                      <label htmlFor="prof-rep-email">Authorized Representative Email</label>
                      <input id="prof-rep-email" type="email" value={profileForm.authorizedRepEmail} onChange={(e) => setProfileForm((p) => ({ ...p, authorizedRepEmail: e.target.value }))} />
                    </div>
                    <div className="sp-field">
                      <label htmlFor="prof-rep-phone">Authorized Representative Phone</label>
                      <input id="prof-rep-phone" value={profileForm.authorizedRepPhone} onChange={(e) => setProfileForm((p) => ({ ...p, authorizedRepPhone: e.target.value }))} />
                    </div>
                  </div>
                  <div className="sp-field">
                    <label htmlFor="prof-desc">Institution Description</label>
                    <textarea id="prof-desc" rows={3} value={profileForm.description} onChange={(e) => setProfileForm((p) => ({ ...p, description: e.target.value }))} />
                  </div>
                  <div className="sp-btn-row" style={{ marginTop: 0 }}>
                    <button type="submit" className="sp-p-btn sp-p-btn--primary sp-p-btn--sm" disabled={savingProfile}>
                      {savingProfile ? 'Saving...' : 'Save Profile'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="sp-grid-2" style={{ fontSize: '14px' }}>
                  <div style={{ padding: '14px', borderRadius: '12px', border: '1px solid var(--sp-border)', display: 'grid', gap: '8px' }}>
                    <strong>Institutional Identity &amp; Verification</strong>
                    <div>Official Name: <strong>{institution.name || '—'}</strong></div>
                    <div>Country: {institution.country || '—'}</div>
                    <div>Address: {onboarding?.address || institution.address || '—'}</div>
                    <div>Registration #: {onboarding?.registrationNumber || '—'}</div>
                    <div>Partnership Status: <strong style={{ textTransform: 'capitalize' }}>{onboarding?.partnershipStatus || institution.partnershipStatus || 'provisional'}</strong></div>
                    <div>Verification Stage: {String(onboarding?.onboardingStage || 'registration_received').replace(/_/g, ' ')}</div>
                  </div>
                  <div style={{ padding: '14px', borderRadius: '12px', border: '1px solid var(--sp-border)', display: 'grid', gap: '8px' }}>
                    <strong>Contact &amp; Representative</strong>
                    <div>Official Email: {onboarding?.officialEmail || institution.officialEmail || '—'}</div>
                    <div>Official Phone: {onboarding?.officialPhone || institution.officialPhone || '—'}</div>
                    <div>Website: {onboarding?.websiteUrl || institution.websiteUrl || '—'}</div>
                    <div>Authorized Rep: {onboarding?.authorizedRepName || '—'} ({onboarding?.authorizedRepEmail || '—'})</div>
                    <div>Your Designation: {institution.title || 'Institution Administrator'}</div>
                  </div>
                </div>
              )}
            </section>
            );
          })()}

          {tab === 'onboarding' && (
            <section className="sp-card-box" style={{ display: 'grid', gap: '16px' }}>
              <div>
                <h2 className="sp-h3" style={{ margin: 0 }}>Institution Onboarding &amp; Verification Progress</h2>
                <small style={{ color: 'var(--sp-muted)' }}>
                  Track verification documents, partnership review status, and academic offering approvals for {institution.name || 'your institution'}.
                </small>
              </div>
              {onboardingLoading ? (
                <p style={{ margin: 0, color: 'var(--sp-muted)' }}>Loading onboarding progress...</p>
              ) : onboarding ? (
                <>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
                    <span className="sp-badge-pill">Stage: {String(onboarding.onboardingStage || '').replace(/_/g, ' ')}</span>
                    <span className="sp-badge-pill">Partnership: {onboarding.partnershipStatus}</span>
                    <span className="sp-badge-pill">{onboarding.isActive ? 'Active Institution' : 'Provisional / Inactive'}</span>
                  </div>
                  {onboarding.onboardingRemarks && (
                    <div className="sp-alert sp-alert--info">{onboarding.onboardingRemarks}</div>
                  )}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
                    {(onboarding.checklist || []).map((st) => (
                      <div key={st.key} style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--sp-border)', background: st.done ? 'rgba(16,185,129,0.06)' : 'transparent' }}>
                        <div style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>Step {st.step}</div>
                        <div style={{ fontWeight: 600, fontSize: '13.5px' }}>{st.done ? '✓ ' : '○ '}{st.label}</div>
                      </div>
                    ))}
                  </div>
                  <div style={{ padding: '14px', borderRadius: '12px', border: '1px solid var(--sp-border)', display: 'grid', gap: '10px' }}>
                    <strong>Upload Verification Document (PDF / PNG / JPG, max 10 MB)</strong>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
                      <select
                        value={docType}
                        onChange={(e) => {
                          setDocType(e.target.value);
                          setReplacesDocId('');
                        }}
                        aria-label="Verification document type"
                        style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--sp-border)' }}
                      >
                        {(onboarding.requiredDocuments || []).map((rd) => (
                          <option key={rd.docType} value={rd.docType}>{rd.label}</option>
                        ))}
                      </select>
                      <input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={(e) => setDocFile(e.target.files?.[0] || null)} />
                      <button
                        type="button"
                        className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                        disabled={uploadingDoc || !docFile}
                        onClick={async () => {
                          if (!docFile) return;
                          setUploadingDoc(true);
                          setError('');
                          try {
                            await uploadInstitutionDocumentApi({ docType, replacesDocumentId: replacesDocId, file: docFile });
                            const fresh = await fetchInstitutionOnboardingApi();
                            setOnboarding(fresh?.onboarding || null);
                            setDocFile(null);
                            setReplacesDocId('');
                            setNotice('Verification document uploaded securely.');
                            await loadBaseData();
                          } catch (err) {
                            setError(err?.message || 'Document upload failed.');
                          } finally {
                            setUploadingDoc(false);
                          }
                        }}
                      >
                        {uploadingDoc ? 'Uploading...' : replacesDocId ? 'Upload Replacement' : 'Upload Document'}
                      </button>
                      {replacesDocId && (
                        <button type="button" className="sp-p-btn sp-p-btn--outline sp-p-btn--sm" onClick={() => setReplacesDocId('')}>
                          Cancel Replacement
                        </button>
                      )}
                    </div>
                    {(() => {
                      const uploadedTypes = new Set((onboarding.documents || []).filter((d) => d.isCurrent).map((d) => d.docType));
                      const missing = (onboarding.requiredDocuments || []).filter((rd) => rd.mandatory && !uploadedTypes.has(rd.docType));
                      if (missing.length === 0) return null;
                      return (
                        <div className="sp-alert sp-alert--warning" style={{ margin: 0, fontSize: '13px' }}>
                          <strong>Missing Required Documents:</strong> {missing.map((m) => m.label).join(' · ')}
                        </div>
                      );
                    })()}
                    {(onboarding.documents || []).length > 0 && (
                      <div style={{ display: 'grid', gap: '8px', marginTop: '6px' }}>
                        {onboarding.documents.map((d) => (
                          <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', fontSize: '13px', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--sp-border)' }}>
                            <div>
                              <div><strong>{d.docType}</strong> · {d.fileName} (v{d.versionNo})</div>
                              <small style={{ color: 'var(--sp-muted)' }}>
                                Uploaded: {new Date(d.createdAt).toLocaleDateString()}
                                {d.reviewerRemarks ? ` · Remarks: ${d.reviewerRemarks}` : ''}
                              </small>
                            </div>
                            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                              <span className={`sp-status-pill sp-status-pill--${d.verifiedStatus === 'verified' ? 'approved' : d.verifiedStatus === 'rejected' || d.verifiedStatus === 'reupload_requested' ? 'rejected' : 'more_info_required'}`}>
                                {String(d.verifiedStatus || 'pending').replace(/_/g, ' ')}
                              </span>
                              {(d.verifiedStatus === 'rejected' || d.verifiedStatus === 'reupload_requested') && d.isCurrent && (
                                <button
                                  type="button"
                                  className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                                  onClick={() => {
                                    setDocType(d.docType);
                                    setReplacesDocId(d.id);
                                  }}
                                >
                                  Replace
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <p style={{ margin: 0, color: 'var(--sp-muted)' }}>No onboarding record available.</p>
              )}
            </section>
          )}

          {tab === 'applications' && (
            <section className="sp-card-box" style={{ display: 'grid', gap: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                <div>
                  <h2 className="sp-h3" style={{ margin: 0 }}>
                    Candidate Applications &amp; Eligibility Review ({instAppTotal})
                  </h2>
                  <small style={{ color: 'var(--sp-muted)' }}>
                    Review academic eligibility and uploaded documents for {institution.name || 'your institution'}, and submit recommendations. Final admission approval and payment verification belong to Super Admin.
                  </small>
                </div>
                {instAppTotalPages > 1 && (
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <button
                      type="button"
                      className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                      disabled={instAppPage <= 1}
                      onClick={() => setInstAppPage((p) => Math.max(1, p - 1))}
                    >
                      Prev
                    </button>
                    <span style={{ fontSize: '13px' }}>Page {instAppPage} of {instAppTotalPages}</span>
                    <button
                      type="button"
                      className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                      disabled={instAppPage >= instAppTotalPages}
                      onClick={() => setInstAppPage((p) => Math.min(instAppTotalPages, p + 1))}
                    >
                      Next
                    </button>
                  </div>
                )}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '10px' }}>
                <input
                  type="search"
                  aria-label="Search institution applications"
                  placeholder="Name, email, reference ID..."
                  value={instAppSearch}
                  onChange={(e) => { setInstAppSearch(e.target.value); setInstAppPage(1); }}
                  style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--sp-border)', fontSize: '13px' }}
                />
                <select
                  aria-label="Filter institution applications by programme"
                  value={instAppCourseFilter}
                  onChange={(e) => { setInstAppCourseFilter(e.target.value); setInstAppPage(1); }}
                  style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--sp-border)', fontSize: '13px' }}
                >
                  <option value="all">All Programmes</option>
                  {instAppProgrammeOptions.map((pr) => (
                    <option key={pr.slug} value={pr.slug}>{pr.title}</option>
                  ))}
                </select>
                <select
                  aria-label="Filter institution applications by status"
                  value={instAppStatusFilter}
                  onChange={(e) => { setInstAppStatusFilter(e.target.value); setInstAppPage(1); }}
                  style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--sp-border)', fontSize: '13px' }}
                >
                  <option value="all">All Statuses</option>
                  <option value="submitted">Submitted</option>
                  <option value="under_review">Under Review</option>
                  <option value="more_info_required">More Info Required</option>
                  <option value="approved">Approved (Awaiting Payment)</option>
                  <option value="enrolled">Enrolled</option>
                  <option value="rejected">Rejected</option>
                  <option value="withdrawn">Withdrawn / Refunded</option>
                </select>
                <input
                  type="date"
                  aria-label="Filter applications from date"
                  value={instAppDateFrom}
                  onChange={(e) => { setInstAppDateFrom(e.target.value); setInstAppPage(1); }}
                  style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--sp-border)', fontSize: '13px' }}
                />
                <input
                  type="date"
                  aria-label="Filter applications to date"
                  value={instAppDateTo}
                  onChange={(e) => { setInstAppDateTo(e.target.value); setInstAppPage(1); }}
                  style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--sp-border)', fontSize: '13px' }}
                />
                <select
                  aria-label="Sort institution applications"
                  value={instAppSort}
                  onChange={(e) => { setInstAppSort(e.target.value); setInstAppPage(1); }}
                  style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--sp-border)', fontSize: '13px' }}
                >
                  <option value="newest">Newest First</option>
                  <option value="oldest">Oldest First</option>
                  <option value="updated">Recently Updated</option>
                  <option value="name_asc">Candidate Name (A–Z)</option>
                </select>
              </div>
              {instAppsLoading ? (
                <p style={{ margin: 0, color: 'var(--sp-muted)' }}>Loading institution applications...</p>
              ) : instApps.length === 0 ? (
                <p style={{ margin: 0, color: 'var(--sp-muted)' }}>No applications match this filter.</p>
              ) : (
                <div style={{ display: 'grid', gap: '14px' }}>
                  {instApps.map((app) => {
                    const canRecommend = ['submitted', 'under_review', 'more_info_required'].includes(app.status);
                    return (
                      <article key={app.id} style={{ padding: '14px', borderRadius: '12px', border: '1px solid var(--sp-border)', display: 'grid', gap: '10px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                          <div>
                            <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--sp-muted)' }}>
                              {app.referenceId} · {app.intakeLabel || 'Intake TBA'}
                            </div>
                            <div style={{ fontSize: '15px', fontWeight: 700 }}>{app.courseTitle}</div>
                            <div style={{ fontSize: '13px', color: 'var(--sp-muted)' }}>
                              Candidate: <strong>{app.studentName}</strong> ({app.studentEmail}) · Qualification: {app.academic?.highestQualification || '—'} ({app.academic?.score || '—'})
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                            <span className={`sp-status-pill sp-status-pill--${app.status}`}>
                              {app.status.replace(/_/g, ' ')}
                            </span>
                            <button
                              type="button"
                              className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                              onClick={() => setExpandedAppId((prev) => (prev === app.id ? null : app.id))}
                            >
                              {expandedAppId === app.id ? 'Hide Details' : 'View Details'}
                            </button>
                          </div>
                        </div>

                        {expandedAppId === app.id && (
                          <div
                            style={{
                              padding: '12px',
                              borderRadius: '10px',
                              background: 'var(--sp-bg)',
                              border: '1px solid var(--sp-border)',
                              display: 'grid',
                              gap: '8px',
                              fontSize: '13px',
                            }}
                          >
                            <div className="sp-grid-2">
                              <div><strong>Applicant:</strong> {app.studentName} ({app.studentEmail})</div>
                              <div><strong>Offering:</strong> {app.offeringCode || '—'} · {app.intakeLabel || '—'}</div>
                              <div><strong>Qualification:</strong> {app.academic?.highestQualification || '—'}</div>
                              <div><strong>Institution / Score:</strong> {app.academic?.institution || '—'} ({app.academic?.score || '—'})</div>
                              <div><strong>Graduation Year:</strong> {app.academic?.graduationYear || '—'}</div>
                              <div><strong>Location:</strong> {app.contact?.city || app.personal?.city || '—'}, {app.contact?.country || app.personal?.country || '—'}</div>
                            </div>
                            {Array.isArray(app.reviewHistory) && app.reviewHistory.length > 0 && (
                              <div style={{ borderTop: '1px solid var(--sp-border)', paddingTop: '8px' }}>
                                <strong>Review Timeline:</strong>
                                <ul style={{ margin: '4px 0 0', paddingLeft: '18px' }}>
                                  {app.reviewHistory.map((rv, idx) => (
                                    <li key={`${app.id}-rv-${idx}`}>
                                      <strong>{rv.label || rv.status}</strong> — {rv.note || 'Recorded'} ({rv.actor || 'System'})
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        )}

                        {app.institutionRecommendation && app.institutionRecommendation !== 'none' && (
                          <div style={{ fontSize: '12.5px', padding: '8px 10px', borderRadius: '8px', background: 'var(--sp-surface-soft, #f8fafc)', border: '1px solid var(--sp-border)' }}>
                            <strong>Recorded Recommendation:</strong> {app.institutionRecommendation.replace(/_/g, ' ')}
                            {app.institutionRecommendationNote ? ` — ${app.institutionRecommendationNote}` : ''}
                          </div>
                        )}

                        {Array.isArray(app.documents) && app.documents.length > 0 && (
                          <div style={{ display: 'grid', gap: '6px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
                              <strong style={{ fontSize: '12.5px' }}>Uploaded Documents ({app.documents.length})</strong>
                              <small style={{ color: 'var(--sp-muted)' }}>Document verification is managed by SkillsPath Admissions.</small>
                            </div>
                            {app.documents.map((doc) => (
                              <div key={doc.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', fontSize: '12.5px', padding: '6px 10px', borderRadius: '8px', background: 'var(--sp-surface-soft, #f9fafb)', border: '1px solid var(--sp-border)' }}>
                                <span>
                                  <strong>{doc.type}:</strong> {doc.fileName}
                                </span>
                                <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                                  <span className={`sp-status-pill sp-status-pill--${doc.verifiedStatus}`}>
                                    {String(doc.verifiedStatus || 'pending').replace(/_/g, ' ')}
                                  </span>
                                  {doc.hasStoredFile && (
                                    <a href={getDocumentDownloadUrl(doc.id)} target="_blank" rel="noreferrer" className="sp-p-btn sp-p-btn--outline sp-p-btn--sm">
                                      View
                                    </a>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {canRecommend && (
                          <div style={{ display: 'grid', gap: '8px' }}>
                            <input
                              type="text"
                              placeholder="Recommendation note for Super Admin..."
                              value={appRecNotes[app.id] || ''}
                              onChange={(e) => setAppRecNotes((p) => ({ ...p, [app.id]: e.target.value }))}
                              style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--sp-border)', fontSize: '13px' }}
                            />
                            <div className="sp-btn-row" style={{ marginTop: 0 }}>
                              <button type="button" disabled={appBusyId === app.id} className="sp-p-btn sp-p-btn--primary sp-p-btn--sm" onClick={() => handleSubmitRecommendation(app, 'recommend_approve')}>
                                Recommend Approval
                              </button>
                              <button type="button" disabled={appBusyId === app.id} className="sp-p-btn sp-p-btn--outline sp-p-btn--sm" onClick={() => handleSubmitRecommendation(app, 'recommend_more_info')}>
                                Recommend More Info
                              </button>
                              <button type="button" disabled={appBusyId === app.id} className="sp-p-btn sp-p-btn--danger sp-p-btn--sm" onClick={() => handleSubmitRecommendation(app, 'recommend_reject')}>
                                Recommend Rejection
                              </button>
                            </div>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {tab === 'programmes' && (
            <AdminProgrammesSection
              mode="institution"
              initialStatusFilter="all"
              canEdit={true}
              onError={setError}
              onNotice={setNotice}
              onDataChanged={loadBaseData}
            />
          )}

          {tab === 'submissions' && (
            <div style={{ display: 'grid', gap: '16px' }}>
              <div className="sp-card-box" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                <div>
                  <h2 className="sp-h3" style={{ margin: 0 }}>Programme Submissions &amp; Approval Tracking</h2>
                  <small style={{ color: 'var(--sp-muted)' }}>
                    Submit draft programmes for Super Admin review, track approval status, and resubmit rejected programmes with corrections.
                  </small>
                </div>
                <button
                  type="button"
                  className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                  onClick={() => setTab('offerings')}
                >
                  Manage Offerings &amp; Eligibility ({offerings.length})
                </button>
              </div>
              <AdminProgrammesSection
                mode="institution"
                initialStatusFilter="submissions"
                canEdit={true}
                onError={setError}
                onNotice={setNotice}
                onDataChanged={loadBaseData}
              />
            </div>
          )}

          {tab === 'offerings' && (
            <section className="sp-card-box sp-table-wrap" style={{ display: 'grid', gap: '14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                <div>
                  <h2 className="sp-h3" style={{ margin: 0 }}>My Programme Offerings ({offerings.length})</h2>
                  <small style={{ color: 'var(--sp-muted)' }}>
                    Strictly scoped to {institution.name || 'your assigned institution'}.
                  </small>
                </div>
                <button type="button" className="sp-p-btn sp-p-btn--outline sp-p-btn--sm" onClick={loadBaseData}>
                  Refresh
                </button>
              </div>
              {offerings.length === 0 ? (
                <p style={{ margin: 0, color: 'var(--sp-muted)' }}>No programme offerings are currently linked to your institution.</p>
              ) : (
                <table className="sp-table">
                  <thead>
                    <tr>
                      <th>Offering Code</th>
                      <th>Programme &amp; Course</th>
                      <th>Duration &amp; Delivery Mode</th>
                      <th>Intake &amp; Schedule</th>
                      <th>Confirmed Enrolments</th>
                      <th>Status</th>
                      <th>Candidates</th>
                    </tr>
                  </thead>
                  <tbody>
                    {offerings.map((off) => (
                      <tr key={off.id}>
                        <td style={{ fontWeight: 700 }}>{off.offeringCode}</td>
                        <td>
                          <div style={{ fontWeight: 700 }}>{off.courseTitle}</div>
                          <small style={{ color: 'var(--sp-muted)' }}>
                            {off.programmeName} ({off.programmeType})
                          </small>
                        </td>
                        <td>
                          <div>{off.durationMonths} months</div>
                          <small style={{ color: 'var(--sp-muted)', textTransform: 'capitalize' }}>
                            {off.studyMode}
                          </small>
                        </td>
                        <td>
                          <div>{off.intakeLabel}</div>
                          {off.applicationDeadline && (
                            <small style={{ color: 'var(--sp-muted)' }}>
                              Deadline: {off.applicationDeadline}
                            </small>
                          )}
                        </td>
                        <td style={{ fontWeight: 700 }}>{off.confirmedEnrolmentCount}</td>
                        <td>
                          <span className={`sp-status-pill sp-status-pill--${off.isActive ? 'approved' : 'rejected'}`}>
                            {off.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                              onClick={() => handleOpenReqEditor(off)}
                            >
                              Configure Requirements
                            </button>
                            <button
                              type="button"
                              className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                              onClick={() => {
                                setCourseFilter(off.courseSlug);
                                setIntakeFilter(off.intakeLabel);
                                setPage(1);
                                setTab('candidates');
                              }}
                            >
                              View List
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {editingOffering && (
                <form
                  onSubmit={handleSaveRequirements}
                  style={{
                    marginTop: '14px',
                    padding: '14px',
                    borderRadius: '12px',
                    border: '1px solid var(--sp-border)',
                    background: 'var(--sp-bg)',
                    display: 'grid',
                    gap: '12px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                    <strong>
                      Configure Admission Requirements — {editingOffering.courseTitle} ({editingOffering.offeringCode})
                    </strong>
                    <button
                      type="button"
                      className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                      onClick={() => setEditingOffering(null)}
                    >
                      Close
                    </button>
                  </div>
                  <div className="sp-grid-3">
                    <div className="sp-field">
                      <label htmlFor="inst-req-qual">Academic Qualification</label>
                      <input
                        id="inst-req-qual"
                        value={reqForm.eligibilityQualification}
                        onChange={(e) => setReqForm((p) => ({ ...p, eligibilityQualification: e.target.value }))}
                        placeholder="e.g. Recognised Bachelor's degree"
                      />
                    </div>
                    <div className="sp-field">
                      <label htmlFor="inst-req-marks">Minimum Marks / CGPA</label>
                      <input
                        id="inst-req-marks"
                        value={reqForm.minMarksRequirement}
                        onChange={(e) => setReqForm((p) => ({ ...p, minMarksRequirement: e.target.value }))}
                        placeholder="e.g. 55% aggregate or 2:2 Honours"
                      />
                    </div>
                    <div className="sp-field">
                      <label htmlFor="inst-req-exp">Work Experience</label>
                      <input
                        id="inst-req-exp"
                        value={reqForm.workExperienceRequirement}
                        onChange={(e) => setReqForm((p) => ({ ...p, workExperienceRequirement: e.target.value }))}
                        placeholder="e.g. Minimum 2 years managerial"
                      />
                    </div>
                  </div>
                  <div className="sp-field">
                    <label htmlFor="inst-req-docs">
                      Required Documents (one per line: category|required/optional|Label)
                    </label>
                    <textarea
                      id="inst-req-docs"
                      rows={3}
                      value={reqForm.requiredDocsText}
                      onChange={(e) => setReqForm((p) => ({ ...p, requiredDocsText: e.target.value }))}
                      placeholder="identity|required|Passport or National ID&#10;academic|required|Bachelor's Degree & Transcripts"
                    />
                  </div>
                  <div className="sp-btn-row" style={{ marginTop: 0 }}>
                    <button type="submit" disabled={reqSaving} className="sp-p-btn sp-p-btn--primary sp-p-btn--sm">
                      {reqSaving ? 'Saving...' : 'Save Requirements'}
                    </button>
                  </div>
                </form>
              )}
            </section>
          )}

          {['candidates', 'by_course', 'by_intake'].includes(tab) && (
            <div style={{ display: 'grid', gap: '16px' }}>
              {tab === 'by_course' && (
                <section className="sp-card-box">
                  <h2 className="sp-h3" style={{ marginBottom: '10px' }}>Course-wise Candidate Lists</h2>
                  <div className="sp-tabs" style={{ marginBottom: 0 }}>
                    <button
                      type="button"
                      className={`sp-tab-btn${courseFilter === 'all' ? ' is-active' : ''}`}
                      onClick={() => { setCourseFilter('all'); setPage(1); }}
                    >
                      All Courses ({metrics.confirmedEnrolments ?? 0})
                    </button>
                    {courseStats.map((c) => (
                      <button
                        key={c.courseSlug}
                        type="button"
                        className={`sp-tab-btn${courseFilter === c.courseSlug ? ' is-active' : ''}`}
                        onClick={() => { setCourseFilter(c.courseSlug); setPage(1); }}
                      >
                        {c.courseTitle} ({c.confirmedEnrolments})
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {tab === 'by_intake' && (
                <section className="sp-card-box">
                  <h2 className="sp-h3" style={{ marginBottom: '10px' }}>Intake-wise Candidate Lists</h2>
                  <div className="sp-tabs" style={{ marginBottom: 0 }}>
                    <button
                      type="button"
                      className={`sp-tab-btn${intakeFilter === 'all' ? ' is-active' : ''}`}
                      onClick={() => { setIntakeFilter('all'); setPage(1); }}
                    >
                      All Intakes ({metrics.confirmedEnrolments ?? 0})
                    </button>
                    {intakeStats.map((item) => (
                      <button
                        key={item.intakeLabel}
                        type="button"
                        className={`sp-tab-btn${intakeFilter === item.intakeLabel ? ' is-active' : ''}`}
                        onClick={() => { setIntakeFilter(item.intakeLabel); setPage(1); }}
                      >
                        {item.intakeLabel} ({item.confirmedEnrolments})
                      </button>
                    ))}
                  </div>
                </section>
              )}

              <form
                className="sp-card-box sp-grid-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  setPage(1);
                  loadCandidates({ page: 1 });
                }}
                style={{ gap: '10px', alignItems: 'flex-end' }}
              >
                <div className="sp-field">
                  <label htmlFor="inst-cand-search">Search Enrolled Candidates</label>
                  <input
                    id="inst-cand-search"
                    type="search"
                    placeholder="Candidate name, ref, enrolment #..."
                    value={candSearch}
                    onChange={(e) => {
                      setCandSearch(e.target.value);
                      setPage(1);
                    }}
                  />
                </div>
                <div className="sp-field">
                  <label htmlFor="inst-cand-course">Filter by Course</label>
                  <select
                    id="inst-cand-course"
                    value={courseFilter}
                    onChange={(e) => {
                      setCourseFilter(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="all">All Courses</option>
                    {(enrollmentsState.filters?.courses || []).map((c) => (
                      <option key={c.slug} value={c.slug}>{c.title}</option>
                    ))}
                  </select>
                </div>
                <div className="sp-field">
                  <label htmlFor="inst-cand-intake">Filter by Intake</label>
                  <select
                    id="inst-cand-intake"
                    value={intakeFilter}
                    onChange={(e) => {
                      setIntakeFilter(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="all">All Intakes</option>
                    {(enrollmentsState.filters?.intakes || []).map((i) => (
                      <option key={i} value={i}>{i}</option>
                    ))}
                  </select>
                </div>
              </form>

              {renderCandidatesTable(enrollmentsState.enrollments)}

              {selectedCandidate && (
                <section className="sp-card-box" aria-live="polite" style={{ display: 'grid', gap: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                    <div>
                      <span className="sp-badge-pill">Academic Administration Record</span>
                      <h3 className="sp-h3" style={{ margin: '4px 0 0' }}>
                        {selectedCandidate.candidateName} ({selectedCandidate.enrollmentNumber})
                      </h3>
                    </div>
                    <button
                      type="button"
                      className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                      onClick={() => setSelectedCandidate(null)}
                    >
                      Close
                    </button>
                  </div>
                  <div className="sp-grid-2" style={{ fontSize: '13.5px' }}>
                    <div><strong>Candidate Ref:</strong> {selectedCandidate.candidateId}</div>
                    <div><strong>Email:</strong> {selectedCandidate.candidateEmail}</div>
                    <div><strong>Application Ref:</strong> {selectedCandidate.applicationRef}</div>
                    <div><strong>Programme:</strong> {selectedCandidate.programmeName || '—'}</div>
                    <div><strong>Course:</strong> {selectedCandidate.courseTitle} ({selectedCandidate.offeringCode})</div>
                    <div><strong>Intake &amp; Mode:</strong> {selectedCandidate.intakeLabel} · {selectedCandidate.studyMode}</div>
                    <div><strong>Qualification:</strong> {selectedCandidate.candidateQualification || '—'} ({selectedCandidate.candidateGraduationYear || '—'})</div>
                    <div><strong>Location:</strong> {selectedCandidate.candidateCity || '—'}, {selectedCandidate.candidateCountry || '—'}</div>
                    <div><strong>Enrolment Status:</strong> {selectedCandidate.status}</div>
                    <div><strong>Entitlement Status:</strong> {selectedCandidate.entitlementStatus || 'active'}</div>
                  </div>
                  <div style={{ borderTop: '1px solid var(--sp-border)', paddingTop: '10px', display: 'grid', gap: '8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                      <strong style={{ fontSize: '13.5px' }}>Enrolled Candidate Documents (Read-Only)</strong>
                      <small style={{ color: 'var(--sp-muted)' }}>Document verification is managed by SkillsPath Admissions.</small>
                    </div>
                    {candidateDocsLoading ? (
                      <p style={{ margin: 0, fontSize: '13px', color: 'var(--sp-muted)' }}>Loading permitted documents...</p>
                    ) : candidateDocs.length === 0 ? (
                      <p style={{ margin: 0, fontSize: '13px', color: 'var(--sp-muted)' }}>
                        No eligible enrolled-candidate documents recorded for this application.
                      </p>
                    ) : (
                      <div style={{ display: 'grid', gap: '6px' }}>
                        {candidateDocs.filter((d) => d.isCurrent !== false).map((d) => (
                          <div
                            key={d.id}
                            style={{
                              padding: '8px 10px',
                              borderRadius: '10px',
                              border: '1px solid var(--sp-border)',
                              fontSize: '12.5px',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              flexWrap: 'wrap',
                              gap: '8px',
                            }}
                          >
                            <div>
                              <strong>{d.type}</strong> · {d.fileName} ({d.fileSize || '—'}) · v{d.versionNo || 1}
                            </div>
                            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                              <span className="sp-status-pill sp-status-pill--approved">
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
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </section>
              )}
            </div>
          )}

          {tab === 'notifications' && (
            <section className="sp-card-box" style={{ display: 'grid', gap: '12px' }}>
              <h2 className="sp-h3" style={{ margin: 0 }}>Institution Account Notifications</h2>
              {notifications.length === 0 ? (
                <p style={{ margin: 0, color: 'var(--sp-muted)' }}>No notifications for your account yet.</p>
              ) : (
                <div style={{ display: 'grid', gap: '10px' }}>
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      style={{
                        padding: '12px',
                        borderRadius: '12px',
                        border: '1px solid var(--sp-border)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: '12px',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700 }}>{n.title}</div>
                        <div style={{ fontSize: '13px', color: 'var(--sp-muted)' }}>{n.message}</div>
                        <small style={{ color: 'var(--sp-muted)' }}>
                          {new Date(n.createdAt).toLocaleString()}
                        </small>
                      </div>
                      {!n.read ? (
                        <button
                          type="button"
                          className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                          onClick={() => handleMarkNotificationRead(n.id)}
                        >
                          Mark Read
                        </button>
                      ) : (
                        <span className="sp-status-pill sp-status-pill--approved">Read</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {tab === 'account' && (
            <div style={{ display: 'grid', gap: '18px' }}>
              <section className="sp-card-box" style={{ display: 'grid', gap: '8px' }}>
                <h2 className="sp-h3" style={{ margin: 0 }}>My Account</h2>
                <div><strong>Full Name:</strong> {user?.fullName}</div>
                <div><strong>Email:</strong> {user?.email}</div>
                <div><strong>Role:</strong> Institution Administrator</div>
                <div><strong>Assigned Institution:</strong> {institution.name || '—'}</div>
                <div><strong>Designation:</strong> {institution.title || 'Institution Administrator'}</div>
              </section>
              <AdminSecuritySection
                user={user}
                recentActivity={[]}
                onError={setError}
                onNotice={setNotice}
              />
            </div>
          )}
        </>
      )}
    </PortalLayout>
  );
}
