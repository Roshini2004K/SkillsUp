import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  Award,
  BarChart3,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  Download,
  Edit3,
  FileCheck2,
  GraduationCap,
  LayoutDashboard,
  MailPlus,
  Power,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import PortalLayout from '../../components/portal/PortalLayout';
import { usePlatform } from '../../context/PlatformContext';
import {
  adminActionApi,
  deleteAdminUniversityApi,
  fetchAdminUniversityDetailApi,
  inviteAdminInstitutionAdminApi,
  resendAdminInstitutionInviteApi,
  reviewAdminCourseApi,
  reviewInstitutionVerificationDocApi,
  setAdminCourseStatusApi,
  updateAdminInstitutionAdminApi,
  updateAdminUniversityApi,
} from '../../api/backendApi';
import {
  AdminEmptyState,
  AdminStatusBadge,
  formatStatusLabel,
} from '../../components/admin/AdminShared';

const PROFILE_TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'info', label: 'University Information', icon: Building2 },
  { id: 'admins', label: 'Institution Administrators', icon: Users },
  { id: 'verification', label: 'Onboarding & Verification', icon: FileCheck2 },
  { id: 'programmes', label: 'Programmes & Offerings', icon: GraduationCap },
  { id: 'applications', label: 'Candidate Applications', icon: ClipboardCheck },
  { id: 'enrolments', label: 'Enrolments', icon: Award },
  { id: 'activity', label: 'Activity & History', icon: Activity },
];

const formatDate = (iso) => {
  if (!iso) return 'Not Provided';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Not Provided';
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
};

const formatDateTime = (iso) => {
  if (!iso) return 'Not Provided';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Not Provided';
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export function UniversityProfilePage() {
  const { universityId } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = usePlatform();
  const isSuperAdmin = Boolean(user?.isSuperAdmin && user?.role === 'admin');

  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState(() => {
    const paramTab = searchParams.get('tab');
    return PROFILE_TABS.some((t) => t.id === paramTab) ? paramTab : 'overview';
  });
  const [busyKey, setBusyKey] = useState('');

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    setSearchParams(tabId === 'overview' ? {} : { tab: tabId }, { replace: true });
  };

  // Tab 2: University Information edit state
  const [isEditingInfo, setIsEditingInfo] = useState(false);
  const [infoForm, setInfoForm] = useState({});
  const [savingInfo, setSavingInfo] = useState(false);

  // Partnership status quick change modal
  const [showPartnershipModal, setShowPartnershipModal] = useState(false);
  const [nextPartnershipStatus, setNextPartnershipStatus] = useState('active');

  // Tab 3: Create / Invite Institution Admin
  const [showAdminForm, setShowAdminForm] = useState(false);
  const [adminForm, setAdminForm] = useState({
    fullName: '',
    email: '',
    countryCode: 'IN',
    phone: '',
    title: 'Institution Administrator',
    isPrimary: false,
  });
  const [selectedAdminDetail, setSelectedAdminDetail] = useState(null);

  // Tab 4: Document Review Modal
  const [docReviewModal, setDocReviewModal] = useState(null); // { doc, status, remarks }

  // Tab 5: Programmes filter & modals
  const [progStatusFilter, setProgStatusFilter] = useState('all');
  const [selectedProgramme, setSelectedProgramme] = useState(null);
  const [progReviewModal, setProgReviewModal] = useState(null); // { course, decision, remarks }

  // Tab 6: Candidate Applications filters & decision modal
  const [appProgFilter, setAppProgFilter] = useState('all');
  const [appStatusFilter, setAppStatusFilter] = useState('all');
  const [appRecFilter, setAppRecFilter] = useState('all');
  const [appDateFrom, setAppDateFrom] = useState('');
  const [appDateTo, setAppDateTo] = useState('');
  const [selectedApp, setSelectedApp] = useState(null);
  const [appDecisionModal, setAppDecisionModal] = useState(null); // { app, status, reviewNote }

  const loadProfile = useCallback(async () => {
    if (!universityId) return;
    setLoading(true);
    setLoadError('');
    try {
      const res = await fetchAdminUniversityDetailApi(universityId);
      setDetail(res);
      const u = res?.university;
      if (u) {
        setInfoForm({
          name: u.name || '',
          officialEmail: u.officialEmail || '',
          officialPhone: u.officialPhone || '',
          websiteUrl: u.websiteUrl || '',
          country: u.country || '',
          address: u.address || '',
          institutionType: u.institutionType || '',
          partnershipStatus: u.partnershipStatus || 'active',
          isActive: Boolean(u.isActive),
        });
        setNextPartnershipStatus(u.partnershipStatus || 'active');
      }
    } catch (err) {
      setLoadError(err?.message || 'Unable to load university profile.');
    } finally {
      setLoading(false);
    }
  }, [universityId]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const uni = detail?.university || null;
  const admins = detail?.institutionAdmins || [];
  const documents = detail?.documents || [];
  const onboarding = detail?.onboarding || null;
  const programmes = detail?.programmes || [];
  const offerings = detail?.offerings || [];
  const applications = detail?.applications || [];
  const enrolments = detail?.enrolments || [];
  const activityLog = detail?.activityLog || [];

  const navItems = [
    {
      id: 'dashboard',
      label: 'Dashboard Overview',
      icon: <LayoutDashboard size={16} />,
      active: false,
      onClick: () => navigate('/admin'),
    },
    {
      id: 'universities',
      label: 'Universities',
      icon: <Building2 size={16} />,
      active: true,
      onClick: () => navigate('/admin?tab=universities'),
    },
    {
      id: 'invitations',
      label: 'Partner Invitations',
      icon: <MailPlus size={16} />,
      active: false,
      onClick: () => navigate('/admin?tab=invitations'),
    },
    {
      id: 'verification',
      label: 'University Verification',
      icon: <FileCheck2 size={16} />,
      active: false,
      onClick: () => navigate('/admin?tab=verification'),
    },
    {
      id: 'applications',
      label: 'Candidate Applications',
      icon: <ClipboardCheck size={16} />,
      active: false,
      onClick: () => navigate('/admin?tab=applications'),
    },
    {
      id: 'programmes',
      label: 'Programme Management',
      icon: <GraduationCap size={16} />,
      active: false,
      onClick: () => navigate('/admin?tab=programmes'),
    },
    {
      id: 'payments',
      label: isSuperAdmin ? 'Payments & Enrolments' : 'Enrolments',
      icon: <CreditCard size={16} />,
      active: false,
      onClick: () => navigate('/admin?tab=payments'),
    },
    {
      id: 'reports',
      label: 'Reports',
      icon: <BarChart3 size={16} />,
      active: false,
      onClick: () => navigate('/admin?tab=reports'),
    },
    {
      id: 'security',
      label: 'Admin Security / Settings',
      icon: <ShieldCheck size={16} />,
      active: false,
      onClick: () => navigate('/admin?tab=security'),
    },
  ];

  const handleSaveInfo = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (String(infoForm.name || '').trim().length < 2) {
      setError('University name must be at least 2 characters.');
      return;
    }
    if (infoForm.websiteUrl && !/^https?:\/\//i.test(infoForm.websiteUrl.trim())) {
      setError('Website URL must start with http:// or https://.');
      return;
    }
    setSavingInfo(true);
    try {
      await updateAdminUniversityApi(uni.id, infoForm);
      setNotice('University information updated successfully.');
      setIsEditingInfo(false);
      await loadProfile();
    } catch (err) {
      setError(err?.message || 'Unable to update university information.');
    } finally {
      setSavingInfo(false);
    }
  };

  const handleChangePartnership = async () => {
    if (!uni) return;
    setError('');
    setNotice('');
    setBusyKey('partnership');
    try {
      await updateAdminUniversityApi(uni.id, { partnershipStatus: nextPartnershipStatus });
      setNotice(`Partnership status updated to ${formatStatusLabel(nextPartnershipStatus)}.`);
      setShowPartnershipModal(false);
      await loadProfile();
    } catch (err) {
      setError(err?.message || 'Unable to change partnership status.');
    } finally {
      setBusyKey('');
    }
  };

  const handleToggleUniversityActive = async () => {
    if (!uni) return;
    const verb = uni.isActive ? 'deactivate' : 'activate';
    if (!window.confirm(`Are you sure you want to ${verb} "${uni.name}"?`)) {
      return;
    }
    setError('');
    setNotice('');
    setBusyKey('toggle-active');
    try {
      await updateAdminUniversityApi(uni.id, { isActive: !uni.isActive });
      setNotice(`${uni.name} is now ${!uni.isActive ? 'active' : 'inactive'}.`);
      await loadProfile();
    } catch (err) {
      setError(err?.message || 'Unable to update university active status.');
    } finally {
      setBusyKey('');
    }
  };

  const handleDeleteUniversity = async () => {
    if (!uni) return;
    if (
      !window.confirm(
        `Permanently remove "${uni.name}"?\n\nThis will permanently delete the institution partner, its institution administrator account(s), programmes, offerings, documents, and all linked data. This action cannot be undone.`
      )
    ) {
      return;
    }
    setError('');
    setNotice('');
    setBusyKey('delete-uni');
    try {
      await deleteAdminUniversityApi(uni.id);
      navigate('/admin?tab=universities');
    } catch (err) {
      setError(err?.message || 'Unable to delete university.');
      setBusyKey('');
    }
  };

  const handleInviteAdmin = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusyKey('invite-admin');
    try {
      const res = await inviteAdminInstitutionAdminApi({
        ...adminForm,
        universityId: uni.id,
      });
      setNotice(
        res?.message ||
          `Invitation created for ${adminForm.email}.`
      );
      setShowAdminForm(false);
      setAdminForm({
        fullName: '',
        email: '',
        countryCode: 'IN',
        phone: '',
        title: 'Institution Administrator',
        isPrimary: false,
      });
      await loadProfile();
    } catch (err) {
      setError(err?.message || 'Unable to create and invite institution administrator.');
    } finally {
      setBusyKey('');
    }
  };

  const handleResendInvite = async (adm) => {
    setError('');
    setNotice('');
    setBusyKey(`resend-${adm.id}`);
    try {
      const res = await resendAdminInstitutionInviteApi(adm.id);
      setNotice(res?.message || `Invitation resent to ${adm.email}.`);
      await loadProfile();
    } catch (err) {
      setError(err?.message || 'Unable to resend invitation.');
    } finally {
      setBusyKey('');
    }
  };

  const handleToggleAdminStatus = async (adm) => {
    const nextStatus = adm.status === 'active' ? 'suspended' : 'active';
    const verb = nextStatus === 'suspended' ? 'suspend' : 'reactivate';
    if (!window.confirm(`Are you sure you want to ${verb} administrator "${adm.fullName}"?`)) {
      return;
    }
    setError('');
    setNotice('');
    setBusyKey(`status-${adm.id}`);
    try {
      await updateAdminInstitutionAdminApi(adm.id, { status: nextStatus });
      setNotice(`${adm.fullName} is now ${nextStatus}.`);
      await loadProfile();
    } catch (err) {
      setError(err?.message || 'Unable to update administrator status.');
    } finally {
      setBusyKey('');
    }
  };

  const handleDocReviewSubmit = async (e) => {
    e.preventDefault();
    if (!docReviewModal) return;
    if (
      (docReviewModal.status === 'rejected' || docReviewModal.status === 'reupload_requested') &&
      !String(docReviewModal.remarks || '').trim()
    ) {
      setError('Please provide remarks explaining the rejection or replacement request.');
      return;
    }
    setError('');
    setNotice('');
    setBusyKey(`doc-${docReviewModal.doc.id}`);
    try {
      await reviewInstitutionVerificationDocApi({
        documentId: docReviewModal.doc.id,
        verifiedStatus: docReviewModal.status,
        remarks: docReviewModal.remarks,
      });
      setNotice(`Document "${docReviewModal.doc.fileName}" marked as ${formatStatusLabel(docReviewModal.status)}.`);
      setDocReviewModal(null);
      await loadProfile();
    } catch (err) {
      setError(err?.message || 'Unable to save document review.');
    } finally {
      setBusyKey('');
    }
  };

  const handleProgrammeReviewSubmit = async (e) => {
    e.preventDefault();
    if (!progReviewModal) return;
    const { course, decision, remarks } = progReviewModal;
    if (decision === 'rejected' && !String(remarks || '').trim()) {
      setError('Please provide remarks when rejecting or requesting changes on a programme.');
      return;
    }
    setError('');
    setNotice('');
    setBusyKey(`prog-${course.id}`);
    try {
      await reviewAdminCourseApi(course.id, decision, remarks);
      setNotice(`Programme "${course.title}" updated to ${formatStatusLabel(decision)}.`);
      setProgReviewModal(null);
      await loadProfile();
    } catch (err) {
      setError(err?.message || 'Unable to update programme review.');
    } finally {
      setBusyKey('');
    }
  };

  const handleProgrammeStatusAction = async (course, action) => {
    const label = action === 'publish' ? 'publish' : 'archive';
    if (!window.confirm(`Are you sure you want to ${label} "${course.title}"?`)) {
      return;
    }
    setError('');
    setNotice('');
    setBusyKey(`prog-${course.id}`);
    try {
      await setAdminCourseStatusApi(course.id, action);
      setNotice(`Programme "${course.title}" ${action === 'publish' ? 'published' : 'archived'}.`);
      await loadProfile();
    } catch (err) {
      setError(err?.message || `Unable to ${action} programme.`);
    } finally {
      setBusyKey('');
    }
  };

  const handleAppDecisionSubmit = async (e) => {
    e.preventDefault();
    if (!appDecisionModal) return;
    setError('');
    setNotice('');
    setBusyKey(`app-${appDecisionModal.app.id}`);
    try {
      await adminActionApi({
        action: 'review_application',
        applicationId: appDecisionModal.app.id,
        status: appDecisionModal.status,
        reviewNote: appDecisionModal.reviewNote,
      });
      setNotice(`Application ${appDecisionModal.app.referenceId} updated to ${formatStatusLabel(appDecisionModal.status)}.`);
      setAppDecisionModal(null);
      await loadProfile();
    } catch (err) {
      setError(err?.message || 'Unable to update application decision.');
    } finally {
      setBusyKey('');
    }
  };

  const filteredProgrammes = useMemo(() => {
    if (progStatusFilter === 'all') return programmes;
    return programmes.filter((p) => p.status === progStatusFilter);
  }, [programmes, progStatusFilter]);

  const filteredApplications = useMemo(() => {
    return applications.filter((a) => {
      if (appProgFilter !== 'all' && a.courseSlug !== appProgFilter) return false;
      if (appStatusFilter !== 'all' && a.status !== appStatusFilter) return false;
      if (appRecFilter !== 'all' && (a.institutionRecommendation || 'none') !== appRecFilter) return false;
      const dStr = (a.submittedAt || a.createdAt || '').slice(0, 10);
      if (appDateFrom && dStr && dStr < appDateFrom) return false;
      if (appDateTo && dStr && dStr > appDateTo) return false;
      return true;
    });
  }, [applications, appProgFilter, appStatusFilter, appRecFilter, appDateFrom, appDateTo]);

  const requiredDocs = onboarding?.requiredDocuments || [];
  const uploadedDocTypes = new Set(documents.filter((d) => d.isCurrent).map((d) => d.docType));
  const missingDocs = requiredDocs.filter((r) => !uploadedDocTypes.has(r.docType));
  const rejectedDocs = documents.filter(
    (d) => d.isCurrent && (d.verifiedStatus === 'rejected' || d.verifiedStatus === 'reupload_requested')
  );

  return (
    <PortalLayout
      title={uni ? `${uni.name} · University Profile` : 'University Profile'}
      subtitle="Manage university partnership details, administrators, verification, programmes, applications, and enrolments."
      navItems={navItems}
      showCurrency={false}
      variant="admin-glass"
    >
      {error && (
        <div className="sp-notice-banner sp-notice-banner--err" role="alert">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <AlertCircle size={17} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError('')}
            aria-label="Dismiss error"
            style={{ background: 'transparent', border: 0, color: 'inherit', cursor: 'pointer', padding: '2px' }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {notice && (
        <div className="sp-notice-banner sp-notice-banner--ok" role="status">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <CheckCircle2 size={17} style={{ flexShrink: 0 }} />
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice('')}
            aria-label="Dismiss notice"
            style={{ background: 'transparent', border: 0, color: 'inherit', cursor: 'pointer', padding: '2px' }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {loading ? (
        <div className="sp-card-box" style={{ display: 'grid', gap: '14px' }} aria-label="Loading university profile">
          <div className="sp-univ-skeleton" style={{ width: '45%', height: '26px' }} />
          <div className="sp-univ-skeleton" style={{ width: '70%' }} />
          <div className="sp-univ-skeleton" style={{ width: '100%', height: '120px' }} />
        </div>
      ) : loadError || !uni ? (
        <div className="sp-card-box" style={{ display: 'grid', gap: '12px' }}>
          <div style={{ color: 'var(--sp-err-ink, #991b1b)', fontWeight: 600 }}>
            {loadError || 'University not found.'}
          </div>
          <div className="sp-btn-row" style={{ marginTop: 0 }}>
            <button type="button" className="sp-p-btn sp-p-btn--outline sp-p-btn--sm" onClick={loadProfile}>
              Retry
            </button>
            <button
              type="button"
              className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
              onClick={() => navigate('/admin?tab=universities')}
            >
              Return to Universities
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '18px' }}>
          {/* Profile Header */}
          <section className="sp-card-box sp-univ-profile-header" aria-label="University profile header">
            <div className="sp-univ-profile-top">
              <div style={{ display: 'grid', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <h2 className="sp-h2" style={{ margin: 0 }}>{uni.name}</h2>
                  <AdminStatusBadge status={uni.dataType || 'real'} />
                  <AdminStatusBadge
                    status={uni.isActive ? 'active' : 'withdrawn'}
                    label={uni.isActive ? 'Active' : 'Inactive'}
                  />
                </div>
                <div className="sp-univ-profile-meta">
                  <span><strong>ID:</strong> {uni.id}</span>
                  <span><strong>Official Email:</strong> {uni.officialEmail || 'Not Provided'}</span>
                  <span><strong>Country:</strong> {uni.country || 'Not Provided'}</span>
                  <span><strong>Created:</strong> {formatDate(uni.createdAt)}</span>
                  <span><strong>Last Updated:</strong> {formatDate(uni.updatedAt)}</span>
                </div>
                <div className="sp-univ-profile-badges">
                  <span style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>Partnership:</span>
                  <AdminStatusBadge status={uni.partnershipStatus} />
                  <span style={{ fontSize: '12px', color: 'var(--sp-muted)', marginLeft: '6px' }}>Verification:</span>
                  <AdminStatusBadge status={uni.verificationStatus || 'not_submitted'} />
                  <span style={{ fontSize: '12px', color: 'var(--sp-muted)', marginLeft: '6px' }}>Onboarding:</span>
                  <AdminStatusBadge status={uni.onboardingStatus || 'not_started'} />
                </div>
              </div>

              <div className="sp-btn-row" style={{ marginTop: 0, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                  onClick={() => navigate('/admin?tab=universities')}
                >
                  <ArrowLeft size={14} />
                  <span>Return to Universities</span>
                </button>
                {isSuperAdmin && (
                  <>
                    <button
                      type="button"
                      className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                      onClick={() => {
                        handleSelectTab('info');
                        setIsEditingInfo(true);
                      }}
                    >
                      <Edit3 size={14} />
                      <span>Edit University</span>
                    </button>
                    <button
                      type="button"
                      className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                      disabled={busyKey === 'toggle-active'}
                      onClick={handleToggleUniversityActive}
                    >
                      <Power size={14} />
                      <span>{uni.isActive ? 'Deactivate' : 'Activate'}</span>
                    </button>
                    <button
                      type="button"
                      className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                      onClick={() => setShowPartnershipModal(true)}
                    >
                      <span>Change Partnership Status</span>
                    </button>
                    <button
                      type="button"
                      className="sp-p-btn sp-p-btn--danger sp-p-btn--sm"
                      disabled={busyKey === 'delete-uni'}
                      title="Permanently Remove Institution & Data"
                      onClick={handleDeleteUniversity}
                    >
                      <Trash2 size={14} />
                      <span>Delete Permanently</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {showPartnershipModal && isSuperAdmin && (
              <div className="sp-admin-detail-card" style={{ marginTop: '6px' }}>
                <strong>Change Partnership Status</strong>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                  <select
                    aria-label="Select partnership status"
                    value={nextPartnershipStatus}
                    onChange={(e) => setNextPartnershipStatus(e.target.value)}
                    style={{ width: 'auto', minWidth: '200px' }}
                  >
                    <option value="active">Active</option>
                    <option value="provisional">Pending (Provisional)</option>
                    <option value="paused">Suspended (Paused)</option>
                    <option value="archived">Terminated (Archived)</option>
                  </select>
                  <button
                    type="button"
                    className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                    disabled={busyKey === 'partnership'}
                    onClick={handleChangePartnership}
                  >
                    {busyKey === 'partnership' ? 'Saving...' : 'Confirm Status Change'}
                  </button>
                  <button
                    type="button"
                    className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                    onClick={() => setShowPartnershipModal(false)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Profile Navigation Tabs */}
          <nav className="sp-univ-profile-tabs" role="tablist" aria-label="University profile sections">
            {PROFILE_TABS.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === t.id}
                  className={`sp-univ-profile-tab${activeTab === t.id ? ' is-active' : ''}`}
                  onClick={() => handleSelectTab(t.id)}
                >
                  <Icon size={14} aria-hidden="true" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </nav>

          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div style={{ display: 'grid', gap: '16px' }}>
              <div className="sp-univ-kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
                <button
                  type="button"
                  className="sp-univ-kpi-card"
                  onClick={() => handleSelectTab('admins')}
                >
                  <span className="sp-univ-kpi-label">Institution Administrators</span>
                  <span className="sp-univ-kpi-value">{admins.length}</span>
                  <span style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>
                    {uni.adminCount ?? 0} active · {uni.pendingAdminCount ?? 0} pending
                  </span>
                </button>
                <button
                  type="button"
                  className="sp-univ-kpi-card"
                  onClick={() => handleSelectTab('verification')}
                >
                  <span className="sp-univ-kpi-label">Verification Documents</span>
                  <span className="sp-univ-kpi-value">{uni.verifiedDocCount ?? 0} / {requiredDocs.length || 3}</span>
                  <span style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>
                    {uni.submittedDocCount ?? 0} uploaded
                  </span>
                </button>
                <button
                  type="button"
                  className="sp-univ-kpi-card"
                  onClick={() => handleSelectTab('programmes')}
                >
                  <span className="sp-univ-kpi-label">Published Programmes</span>
                  <span className="sp-univ-kpi-value">{uni.publishedCourseCount ?? 0}</span>
                  <span style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>
                    of {programmes.length} total · {offerings.length} offerings
                  </span>
                </button>
                <button
                  type="button"
                  className="sp-univ-kpi-card"
                  onClick={() => handleSelectTab('applications')}
                >
                  <span className="sp-univ-kpi-label">Candidate Applications</span>
                  <span className="sp-univ-kpi-value">{applications.length}</span>
                  <span style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>
                    View application pipeline →
                  </span>
                </button>
                <button
                  type="button"
                  className="sp-univ-kpi-card"
                  onClick={() => handleSelectTab('enrolments')}
                >
                  <span className="sp-univ-kpi-label">Confirmed Enrolments</span>
                  <span className="sp-univ-kpi-value">{enrolments.length}</span>
                  <span style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>
                    View enrolled students →
                  </span>
                </button>
              </div>

              <div className="sp-admin-detail-grid">
                <div className="sp-admin-detail-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <strong>University Identity &amp; Contact</strong>
                    <button
                      type="button"
                      className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                      onClick={() => handleSelectTab('info')}
                    >
                      Full Details
                    </button>
                  </div>
                  <span style={{ fontSize: '13px' }}>
                    <strong>Country:</strong> {uni.country || 'Not Provided'}
                  </span>
                  <span style={{ fontSize: '13px' }}>
                    <strong>Address:</strong> {uni.address || 'Not Provided'}
                  </span>
                  <span style={{ fontSize: '13px' }}>
                    <strong>Official Email:</strong>{' '}
                    {uni.officialEmail ? (
                      <a href={`mailto:${uni.officialEmail}`}>{uni.officialEmail}</a>
                    ) : (
                      'Not Provided'
                    )}
                  </span>
                  <span style={{ fontSize: '13px' }}>
                    <strong>Phone:</strong>{' '}
                    {uni.officialPhone ? (
                      <a href={`tel:${uni.officialPhone}`}>{uni.officialPhone}</a>
                    ) : (
                      'Not Provided'
                    )}
                  </span>
                  <span style={{ fontSize: '13px' }}>
                    <strong>Website:</strong>{' '}
                    {uni.websiteUrl ? (
                      <a href={uni.websiteUrl} target="_blank" rel="noopener noreferrer">
                        {uni.websiteUrl}
                      </a>
                    ) : (
                      'Not Provided'
                    )}
                  </span>
                </div>

                <div className="sp-admin-detail-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <strong>Registration &amp; Representative</strong>
                    <AdminStatusBadge
                      status={uni.isActive ? 'active' : 'withdrawn'}
                      label={uni.isActive ? 'Active' : 'Inactive'}
                    />
                  </div>
                  <span style={{ fontSize: '13px' }}>
                    <strong>Institution Type:</strong>{' '}
                    {uni.institutionType ? formatStatusLabel(uni.institutionType) : 'Not Provided'}
                  </span>
                  <span style={{ fontSize: '13px' }}>
                    <strong>Registration No.:</strong> {uni.registrationNumber || 'Not Provided'}
                  </span>
                  <span style={{ fontSize: '13px' }}>
                    <strong>Authorized Rep:</strong> {uni.authorizedRepName || 'Not Provided'}
                  </span>
                  <span style={{ fontSize: '13px' }}>
                    <strong>Rep Email:</strong> {uni.authorizedRepEmail || 'Not Provided'}
                  </span>
                  <span style={{ fontSize: '13px' }}>
                    <strong>Rep Phone:</strong> {uni.authorizedRepPhone || 'Not Provided'}
                  </span>
                </div>

                <div className="sp-admin-detail-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <strong>Verification &amp; Onboarding Progress</strong>
                    <button
                      type="button"
                      className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                      onClick={() => handleSelectTab('verification')}
                    >
                      Review
                    </button>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <AdminStatusBadge status={uni.verificationStatus || 'not_submitted'} />
                    <AdminStatusBadge status={uni.onboardingStatus || 'not_started'} />
                  </div>
                  <span style={{ fontSize: '13px' }}>
                    Stage: {uni.onboardingStage ? formatStatusLabel(uni.onboardingStage) : 'Not Started'}
                  </span>
                  <span style={{ fontSize: '13px' }}>
                    Missing Required Documents: {missingDocs.length} · Rejected: {rejectedDocs.length}
                  </span>
                </div>

                <div className="sp-admin-detail-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <strong>Administrator Account Summary</strong>
                    <button
                      type="button"
                      className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                      onClick={() => handleSelectTab('admins')}
                    >
                      Manage Admins
                    </button>
                  </div>
                  <AdminStatusBadge status={uni.adminAccountStatus || 'not_provisioned'} />
                  {admins.length === 0 ? (
                    <span style={{ fontSize: '13px', color: 'var(--sp-muted)' }}>No administrators provisioned yet.</span>
                  ) : (
                    <span style={{ fontSize: '13px', color: 'var(--sp-muted)' }}>
                      {uni.adminCount ?? 0} active · {uni.pendingAdminCount ?? 0} pending · {uni.suspendedAdminCount ?? 0} suspended
                    </span>
                  )}
                </div>

                <div className="sp-admin-detail-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <strong>Programme Summary</strong>
                    <button
                      type="button"
                      className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                      onClick={() => handleSelectTab('programmes')}
                    >
                      View Programmes
                    </button>
                  </div>
                  <span style={{ fontSize: '13px' }}>
                    Published: <strong>{uni.publishedCourseCount ?? 0}</strong> of {programmes.length} total
                  </span>
                  <span style={{ fontSize: '13px' }}>
                    Active Intakes &amp; Offerings: <strong>{offerings.length}</strong>
                  </span>
                </div>

                <div className="sp-admin-detail-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <strong>Recent Activity</strong>
                    <button
                      type="button"
                      className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                      onClick={() => handleSelectTab('activity')}
                    >
                      Full History
                    </button>
                  </div>
                  {activityLog.length === 0 ? (
                    <span style={{ fontSize: '13px', color: 'var(--sp-muted)' }}>No recorded audit events yet.</span>
                  ) : (
                    activityLog.slice(0, 4).map((ev) => (
                      <span key={ev.id} style={{ fontSize: '12.5px' }}>
                        <strong>{ev.action}</strong> · {formatDateTime(ev.createdAt)}
                      </span>
                    ))
                  )}
                </div>
              </div>

              {/* Complete Profile Snapshot: Admins & Programmes */}
              <div className="sp-admin-detail-grid">
                <div className="sp-card-box" style={{ display: 'grid', gap: '10px', alignContent: 'start' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <h3 className="sp-h3" style={{ margin: 0 }}>Institution Administrators ({admins.length})</h3>
                    <button
                      type="button"
                      className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                      onClick={() => handleSelectTab('admins')}
                    >
                      Manage →
                    </button>
                  </div>
                  {admins.length === 0 ? (
                    <span style={{ fontSize: '13px', color: 'var(--sp-muted)' }}>
                      No institution administrator accounts assigned yet.
                    </span>
                  ) : (
                    <div style={{ display: 'grid', gap: '8px' }}>
                      {admins.slice(0, 5).map((adm) => (
                        <div
                          key={adm.id}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '8px',
                            padding: '8px 10px',
                            borderRadius: '8px',
                            background: 'var(--sp-surface-soft, rgba(0,0,0,0.03))',
                          }}
                        >
                          <div style={{ display: 'grid', gap: '2px' }}>
                            <span style={{ fontSize: '13px', fontWeight: 600 }}>
                              {adm.fullName} {adm.isPrimary ? '· Primary' : ''}
                            </span>
                            <span style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>
                              {adm.email} · {adm.title || 'Institution Administrator'}
                            </span>
                          </div>
                          <AdminStatusBadge status={adm.accountStatus || adm.status} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="sp-card-box" style={{ display: 'grid', gap: '10px', alignContent: 'start' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <h3 className="sp-h3" style={{ margin: 0 }}>Programmes ({programmes.length})</h3>
                    <button
                      type="button"
                      className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                      onClick={() => handleSelectTab('programmes')}
                    >
                      View All →
                    </button>
                  </div>
                  {programmes.length === 0 ? (
                    <span style={{ fontSize: '13px', color: 'var(--sp-muted)' }}>
                      No programmes created for this university yet.
                    </span>
                  ) : (
                    <div style={{ display: 'grid', gap: '8px' }}>
                      {programmes.slice(0, 5).map((prog) => (
                        <div
                          key={prog.id}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '8px',
                            padding: '8px 10px',
                            borderRadius: '8px',
                            background: 'var(--sp-surface-soft, rgba(0,0,0,0.03))',
                          }}
                        >
                          <div style={{ display: 'grid', gap: '2px' }}>
                            <span style={{ fontSize: '13px', fontWeight: 600 }}>{prog.title}</span>
                            <span style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>
                              {prog.field} · {prog.level} · {prog.offeringCount ?? 0} offering(s)
                            </span>
                          </div>
                          <AdminStatusBadge status={prog.status} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: UNIVERSITY INFORMATION */}
          {activeTab === 'info' && (
            <div className="sp-card-box" style={{ display: 'grid', gap: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                <h3 className="sp-h3" style={{ margin: 0 }}>University Information</h3>
                {isSuperAdmin && !isEditingInfo && (
                  <button
                    type="button"
                    className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                    onClick={() => setIsEditingInfo(true)}
                  >
                    <Edit3 size={14} />
                    <span>Edit Information</span>
                  </button>
                )}
              </div>

              {isEditingInfo && isSuperAdmin ? (
                <form onSubmit={handleSaveInfo} style={{ display: 'grid', gap: '14px' }}>
                  <div className="sp-grid-2">
                    <div className="sp-field">
                      <label htmlFor="prof-name">University Name *</label>
                      <input
                        id="prof-name"
                        required
                        value={infoForm.name}
                        onChange={(e) => setInfoForm((p) => ({ ...p, name: e.target.value }))}
                      />
                    </div>
                    <div className="sp-field">
                      <label htmlFor="prof-email">Official Email</label>
                      <input
                        id="prof-email"
                        type="email"
                        value={infoForm.officialEmail}
                        onChange={(e) => setInfoForm((p) => ({ ...p, officialEmail: e.target.value }))}
                      />
                    </div>
                    <div className="sp-field">
                      <label htmlFor="prof-phone">Contact Phone</label>
                      <input
                        id="prof-phone"
                        value={infoForm.officialPhone}
                        onChange={(e) => setInfoForm((p) => ({ ...p, officialPhone: e.target.value }))}
                      />
                    </div>
                    <div className="sp-field">
                      <label htmlFor="prof-web">Website</label>
                      <input
                        id="prof-web"
                        placeholder="https://..."
                        value={infoForm.websiteUrl}
                        onChange={(e) => setInfoForm((p) => ({ ...p, websiteUrl: e.target.value }))}
                      />
                    </div>
                    <div className="sp-field">
                      <label htmlFor="prof-country">Country</label>
                      <input
                        id="prof-country"
                        value={infoForm.country}
                        onChange={(e) => setInfoForm((p) => ({ ...p, country: e.target.value }))}
                      />
                    </div>
                    <div className="sp-field">
                      <label htmlFor="prof-address">Address</label>
                      <input
                        id="prof-address"
                        value={infoForm.address}
                        onChange={(e) => setInfoForm((p) => ({ ...p, address: e.target.value }))}
                      />
                    </div>
                    <div className="sp-field">
                      <label htmlFor="prof-type">University Type</label>
                      <select
                        id="prof-type"
                        value={infoForm.institutionType}
                        onChange={(e) => setInfoForm((p) => ({ ...p, institutionType: e.target.value }))}
                      >
                        <option value="">Select type...</option>
                        <option value="university">University</option>
                        <option value="college">College</option>
                        <option value="specialist_institute">Specialist Institute</option>
                        <option value="edtech_partner">EdTech Partner</option>
                      </select>
                    </div>
                    <div className="sp-field">
                      <label htmlFor="prof-partnership">Partnership Status</label>
                      <select
                        id="prof-partnership"
                        value={infoForm.partnershipStatus}
                        onChange={(e) => setInfoForm((p) => ({ ...p, partnershipStatus: e.target.value }))}
                      >
                        <option value="active">Active</option>
                        <option value="provisional">Pending (Provisional)</option>
                        <option value="paused">Suspended (Paused)</option>
                        <option value="archived">Terminated (Archived)</option>
                      </select>
                    </div>
                  </div>

                  <label className="sp-consent-label">
                    <input
                      type="checkbox"
                      checked={Boolean(infoForm.isActive)}
                      onChange={(e) => setInfoForm((p) => ({ ...p, isActive: e.target.checked }))}
                    />
                    <span>University is Active</span>
                  </label>

                  <div className="sp-btn-row" style={{ marginTop: 0 }}>
                    <button type="submit" disabled={savingInfo} className="sp-p-btn sp-p-btn--primary sp-p-btn--sm">
                      {savingInfo ? 'Saving...' : 'Save Changes'}
                    </button>
                    <button
                      type="button"
                      className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                      onClick={() => setIsEditingInfo(false)}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="sp-admin-detail-grid">
                  <div className="sp-admin-detail-card">
                    <strong>Identity &amp; Contact</strong>
                    <span style={{ fontSize: '13px' }}>University Name: <strong>{uni.name}</strong></span>
                    <span style={{ fontSize: '13px' }}>Public ID: {uni.id}</span>
                    <span style={{ fontSize: '13px' }}>Slug: {uni.slug || 'Not Provided'}</span>
                    <span style={{ fontSize: '13px' }}>
                      Official Email:{' '}
                      {uni.officialEmail ? <a href={`mailto:${uni.officialEmail}`}>{uni.officialEmail}</a> : 'Not Provided'}
                    </span>
                    <span style={{ fontSize: '13px' }}>
                      Contact Phone:{' '}
                      {uni.officialPhone ? <a href={`tel:${uni.officialPhone}`}>{uni.officialPhone}</a> : 'Not Provided'}
                    </span>
                    <span style={{ fontSize: '13px' }}>
                      Website:{' '}
                      {uni.websiteUrl ? (
                        <a href={uni.websiteUrl} target="_blank" rel="noopener noreferrer">
                          {uni.websiteUrl}
                        </a>
                      ) : (
                        'Not Provided'
                      )}
                    </span>
                  </div>
                  <div className="sp-admin-detail-card">
                    <strong>Location &amp; Classification</strong>
                    <span style={{ fontSize: '13px' }}>Country: {uni.country || 'Not Provided'}</span>
                    <span style={{ fontSize: '13px' }}>Address: {uni.address || 'Not Provided'}</span>
                    <span style={{ fontSize: '13px' }}>
                      University Type: {uni.institutionType ? formatStatusLabel(uni.institutionType) : 'Not Provided'}
                    </span>
                    <span style={{ fontSize: '13px' }}>Registration Number: {uni.registrationNumber || 'Not Provided'}</span>
                    <span style={{ fontSize: '13px' }}>Data Type: {formatStatusLabel(uni.dataType || 'real')}</span>
                  </div>
                  <div className="sp-admin-detail-card">
                    <strong>Authorized Representative</strong>
                    <span style={{ fontSize: '13px' }}>Name: {uni.authorizedRepName || 'Not Provided'}</span>
                    <span style={{ fontSize: '13px' }}>
                      Email:{' '}
                      {uni.authorizedRepEmail ? (
                        <a href={`mailto:${uni.authorizedRepEmail}`}>{uni.authorizedRepEmail}</a>
                      ) : (
                        'Not Provided'
                      )}
                    </span>
                    <span style={{ fontSize: '13px' }}>
                      Phone:{' '}
                      {uni.authorizedRepPhone ? (
                        <a href={`tel:${uni.authorizedRepPhone}`}>{uni.authorizedRepPhone}</a>
                      ) : (
                        'Not Provided'
                      )}
                    </span>
                  </div>
                  <div className="sp-admin-detail-card">
                    <strong>Partnership &amp; Audit Dates</strong>
                    <span style={{ fontSize: '13px' }}>Partnership Status: {formatStatusLabel(uni.partnershipStatus)}</span>
                    <span style={{ fontSize: '13px' }}>Active Flag: {uni.isActive ? 'Active' : 'Inactive'}</span>
                    <span style={{ fontSize: '13px' }}>
                      Onboarding Stage: {uni.onboardingStage ? formatStatusLabel(uni.onboardingStage) : 'Not Started'}
                    </span>
                    <span style={{ fontSize: '13px' }}>Created Date: {formatDateTime(uni.createdAt)}</span>
                    <span style={{ fontSize: '13px' }}>Last Updated: {formatDateTime(uni.updatedAt)}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: INSTITUTION ADMINISTRATORS */}
          {activeTab === 'admins' && (
            <div style={{ display: 'grid', gap: '16px' }}>
              <div className="sp-card-box" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                <div>
                  <h3 className="sp-h3" style={{ margin: 0 }}>Institution Administrators ({admins.length})</h3>
                  <small style={{ color: 'var(--sp-muted)' }}>
                    Manage administrator accounts and invitations belonging strictly to {uni.name}.
                  </small>
                </div>
                {isSuperAdmin && (
                  <button
                    type="button"
                    className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                    onClick={() => setShowAdminForm((s) => !s)}
                  >
                    <UserPlus size={14} />
                    <span>{showAdminForm ? 'Close Form' : 'Create & Invite Administrator'}</span>
                  </button>
                )}
              </div>

              {showAdminForm && isSuperAdmin && (
                <form onSubmit={handleInviteAdmin} className="sp-card-box" style={{ display: 'grid', gap: '14px' }}>
                  <h4 className="sp-h3" style={{ margin: 0 }}>Create &amp; Send Institution Administrator Invitation</h4>
                  <div className="sp-grid-2">
                    <div className="sp-field">
                      <label htmlFor="ia-fullname">Full Name *</label>
                      <input
                        id="ia-fullname"
                        required
                        value={adminForm.fullName}
                        onChange={(e) => setAdminForm((p) => ({ ...p, fullName: e.target.value }))}
                      />
                    </div>
                    <div className="sp-field">
                      <label htmlFor="ia-email">Official Email *</label>
                      <input
                        id="ia-email"
                        type="email"
                        required
                        value={adminForm.email}
                        onChange={(e) => setAdminForm((p) => ({ ...p, email: e.target.value }))}
                      />
                    </div>
                    <div className="sp-field">
                      <label htmlFor="ia-phone">Phone Number *</label>
                      <input
                        id="ia-phone"
                        required
                        placeholder="+91 9876543210"
                        value={adminForm.phone}
                        onChange={(e) => setAdminForm((p) => ({ ...p, phone: e.target.value }))}
                      />
                    </div>
                    <div className="sp-field">
                      <label htmlFor="ia-title">Role / Title</label>
                      <input
                        id="ia-title"
                        value={adminForm.title}
                        onChange={(e) => setAdminForm((p) => ({ ...p, title: e.target.value }))}
                      />
                    </div>
                  </div>
                  <div className="sp-btn-row" style={{ marginTop: 0 }}>
                    <button
                      type="submit"
                      disabled={busyKey === 'invite-admin'}
                      className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                    >
                      {busyKey === 'invite-admin' ? 'Sending...' : 'Create Administrator & Send Invitation'}
                    </button>
                    <button
                      type="button"
                      className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                      onClick={() => setShowAdminForm(false)}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {admins.length === 0 ? (
                <AdminEmptyState
                  title="No institution administrators assigned"
                  description="Create and invite an administrator for this university to begin onboarding."
                />
              ) : (
                <div className="sp-card-box sp-table-wrap" style={{ padding: 0 }}>
                  <table className="sp-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Account Status</th>
                        <th>Invitation Status</th>
                        <th>Verification Status</th>
                        <th>Last Login</th>
                        <th>Created Date</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {admins.map((adm) => (
                        <tr key={adm.id}>
                          <td>
                            <div style={{ fontWeight: 700 }}>{adm.fullName}</div>
                            <small style={{ color: 'var(--sp-muted)' }}>{adm.title}</small>
                          </td>
                          <td>{adm.email}</td>
                          <td><AdminStatusBadge status={adm.accountStatus} /></td>
                          <td>
                            {adm.inviteStatus ? (
                              <AdminStatusBadge status={adm.inviteStatus} />
                            ) : (
                              <span style={{ color: 'var(--sp-muted)' }}>Not Provided</span>
                            )}
                          </td>
                          <td>
                            <AdminStatusBadge
                              status={adm.userStatus === 'pending_verification' ? 'pending_verification' : adm.totpEnabled ? 'verified' : 'active'}
                              label={
                                adm.userStatus === 'pending_verification'
                                  ? 'Pending Verification'
                                  : adm.totpEnabled
                                    ? 'Verified (MFA Enabled)'
                                    : 'Email Active'
                              }
                            />
                          </td>
                          <td>{adm.lastLoginAt ? formatDateTime(adm.lastLoginAt) : 'Never'}</td>
                          <td>{formatDate(adm.createdAt)}</td>
                          <td>
                            <div className="sp-btn-row" style={{ marginTop: 0, flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                                onClick={() => setSelectedAdminDetail(adm)}
                              >
                                Details
                              </button>
                              {isSuperAdmin && adm.accountStatus !== 'active' && adm.status !== 'suspended' && (
                                <button
                                  type="button"
                                  className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                                  disabled={busyKey === `resend-${adm.id}`}
                                  onClick={() => handleResendInvite(adm)}
                                >
                                  <RefreshCw size={12} />
                                  <span>{busyKey === `resend-${adm.id}` ? 'Sending...' : 'Resend Invite'}</span>
                                </button>
                              )}
                              {isSuperAdmin && (
                                <button
                                  type="button"
                                  className={`sp-p-btn sp-p-btn--sm ${adm.status === 'active' ? 'sp-p-btn--danger' : 'sp-p-btn--primary'}`}
                                  disabled={busyKey === `status-${adm.id}`}
                                  onClick={() => handleToggleAdminStatus(adm)}
                                >
                                  {adm.status === 'active' ? 'Suspend' : 'Reactivate'}
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {selectedAdminDetail && (
                <div className="sp-card-box sp-admin-detail-panel">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h4 className="sp-h3" style={{ margin: 0 }}>Administrator Details: {selectedAdminDetail.fullName}</h4>
                    <button
                      type="button"
                      className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                      onClick={() => setSelectedAdminDetail(null)}
                    >
                      Close
                    </button>
                  </div>
                  <div className="sp-admin-detail-grid">
                    <div className="sp-admin-detail-card">
                      <strong>Account</strong>
                      <span style={{ fontSize: '13px' }}>Assignment ID: {selectedAdminDetail.id}</span>
                      <span style={{ fontSize: '13px' }}>Email: {selectedAdminDetail.email}</span>
                      <span style={{ fontSize: '13px' }}>Phone: {selectedAdminDetail.phone || 'Not Provided'}</span>
                      <span style={{ fontSize: '13px' }}>Title: {selectedAdminDetail.title}</span>
                    </div>
                    <div className="sp-admin-detail-card">
                      <strong>Invitation &amp; Security</strong>
                      <span style={{ fontSize: '13px' }}>
                        Invite Status: {selectedAdminDetail.inviteStatus ? formatStatusLabel(selectedAdminDetail.inviteStatus) : 'None'}
                      </span>
                      <span style={{ fontSize: '13px' }}>
                        Invite Sent: {selectedAdminDetail.inviteCreatedAt ? formatDateTime(selectedAdminDetail.inviteCreatedAt) : 'Not Provided'}
                      </span>
                      <span style={{ fontSize: '13px' }}>
                        Invite Expires: {selectedAdminDetail.inviteExpiresAt ? formatDateTime(selectedAdminDetail.inviteExpiresAt) : 'Not Provided'}
                      </span>
                      <span style={{ fontSize: '13px' }}>
                        MFA (TOTP): {selectedAdminDetail.totpEnabled ? 'Enabled' : 'Not Configured'}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: ONBOARDING & VERIFICATION */}
          {activeTab === 'verification' && (
            <div style={{ display: 'grid', gap: '16px' }}>
              <div className="sp-admin-detail-grid">
                <div className="sp-card-box sp-admin-detail-card">
                  <strong>Onboarding Progress</strong>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <AdminStatusBadge status={uni.onboardingStatus || 'not_started'} />
                    <span style={{ fontSize: '13px', color: 'var(--sp-muted)' }}>
                      {uni.onboardingStage ? formatStatusLabel(uni.onboardingStage) : 'Not Started'}
                    </span>
                  </div>
                  {(onboarding?.checklist || []).length > 0 && (
                    <ul style={{ margin: '6px 0 0', paddingLeft: '18px', fontSize: '12.5px', display: 'grid', gap: '4px' }}>
                      {onboarding.checklist.map((step) => (
                        <li key={step.key} style={{ color: step.done ? 'var(--sp-ok-ink, #15803d)' : 'var(--sp-muted)' }}>
                          {step.done ? '✓' : '○'} {step.label}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="sp-card-box sp-admin-detail-card">
                  <strong>Required Documents ({requiredDocs.length})</strong>
                  {requiredDocs.map((reqDoc) => {
                    const matched = documents.find((d) => d.isCurrent && d.docType === reqDoc.docType);
                    return (
                      <div key={reqDoc.docType} style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', fontSize: '12.5px', alignItems: 'center' }}>
                        <span>{reqDoc.label}</span>
                        <AdminStatusBadge status={matched ? matched.verifiedStatus : 'not_submitted'} />
                      </div>
                    );
                  })}
                </div>
              </div>

              {missingDocs.length > 0 && (
                <div className="sp-card-box" style={{ borderLeft: '4px solid #f59e0b' }}>
                  <strong>Missing Required Documents ({missingDocs.length})</strong>
                  <ul style={{ margin: '6px 0 0', paddingLeft: '18px', fontSize: '13px' }}>
                    {missingDocs.map((m) => (
                      <li key={m.docType}>{m.label}</li>
                    ))}
                  </ul>
                </div>
              )}

              {rejectedDocs.length > 0 && (
                <div className="sp-card-box" style={{ borderLeft: '4px solid #dc2626' }}>
                  <strong>Rejected / Replacement Requested Documents ({rejectedDocs.length})</strong>
                  <ul style={{ margin: '6px 0 0', paddingLeft: '18px', fontSize: '13px' }}>
                    {rejectedDocs.map((r) => (
                      <li key={r.id}>
                        {r.fileName} ({r.docType}) — {r.reviewerRemarks || 'No remarks provided'}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {documents.length === 0 ? (
                <AdminEmptyState
                  title="No verification documents uploaded"
                  description="This university has not uploaded any verification documents yet."
                />
              ) : (
                <div className="sp-card-box sp-table-wrap" style={{ padding: 0 }}>
                  <table className="sp-table">
                    <thead>
                      <tr>
                        <th>Document Name &amp; Type</th>
                        <th>Upload Date</th>
                        <th>Review Status</th>
                        <th>Reviewer Remarks</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {documents.map((doc) => (
                        <tr key={doc.id}>
                          <td>
                            <div style={{ fontWeight: 700 }}>{doc.fileName}</div>
                            <small style={{ color: 'var(--sp-muted)' }}>
                              {doc.docType} · v{doc.versionNo} · {doc.fileSize || '—'}
                            </small>
                          </td>
                          <td>{formatDateTime(doc.createdAt)}</td>
                          <td><AdminStatusBadge status={doc.verifiedStatus} /></td>
                          <td>{doc.reviewerRemarks || <span style={{ color: 'var(--sp-muted)' }}>None</span>}</td>
                          <td>
                            <div className="sp-btn-row" style={{ marginTop: 0, flexWrap: 'wrap' }}>
                              <a
                                href={`/api/institution/documents.php?id=${encodeURIComponent(doc.id)}&download=1`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                                style={{ textDecoration: 'none' }}
                              >
                                <Download size={13} />
                                <span>Download</span>
                              </a>
                              {isSuperAdmin && (
                                <>
                                  <button
                                    type="button"
                                    className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                                    onClick={() => setDocReviewModal({ doc, status: 'verified', remarks: doc.reviewerRemarks || 'Verified by Super Admin.' })}
                                  >
                                    Approve
                                  </button>
                                  <button
                                    type="button"
                                    className="sp-p-btn sp-p-btn--danger sp-p-btn--sm"
                                    onClick={() => setDocReviewModal({ doc, status: 'rejected', remarks: '' })}
                                  >
                                    Reject
                                  </button>
                                  <button
                                    type="button"
                                    className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                                    onClick={() => setDocReviewModal({ doc, status: 'reupload_requested', remarks: '' })}
                                  >
                                    Request Replacement
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {docReviewModal && (
                <form onSubmit={handleDocReviewSubmit} className="sp-card-box" style={{ display: 'grid', gap: '12px' }}>
                  <h4 className="sp-h3" style={{ margin: 0 }}>
                    {formatStatusLabel(docReviewModal.status)}: {docReviewModal.doc.fileName}
                  </h4>
                  <div className="sp-field">
                    <label htmlFor="doc-review-remarks">
                      Reviewer Remarks {docReviewModal.status !== 'verified' ? '*' : '(Optional)'}
                    </label>
                    <textarea
                      id="doc-review-remarks"
                      rows={3}
                      required={docReviewModal.status !== 'verified'}
                      value={docReviewModal.remarks}
                      onChange={(e) => setDocReviewModal((p) => ({ ...p, remarks: e.target.value }))}
                    />
                  </div>
                  <div className="sp-btn-row" style={{ marginTop: 0 }}>
                    <button
                      type="submit"
                      disabled={busyKey === `doc-${docReviewModal.doc.id}`}
                      className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                    >
                      Confirm Decision
                    </button>
                    <button
                      type="button"
                      className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                      onClick={() => setDocReviewModal(null)}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* TAB 5: PROGRAMMES & OFFERINGS */}
          {activeTab === 'programmes' && (
            <div style={{ display: 'grid', gap: '16px' }}>
              <div className="sp-card-box" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <h3 className="sp-h3" style={{ margin: 0 }}>Programmes ({filteredProgrammes.length})</h3>
                  <small style={{ color: 'var(--sp-muted)' }}>
                    All programmes &amp; offerings belonging strictly to {uni.name}.
                  </small>
                </div>
                <div className="sp-field" style={{ minWidth: '220px' }}>
                  <label htmlFor="prof-prog-filter">Filter by Status</label>
                  <select
                    id="prof-prog-filter"
                    value={progStatusFilter}
                    onChange={(e) => setProgStatusFilter(e.target.value)}
                  >
                    <option value="all">All Statuses</option>
                    <option value="draft">Draft</option>
                    <option value="submitted_for_review">Submitted for Review</option>
                    <option value="under_review">Under Review</option>
                    <option value="approved">Approved</option>
                    <option value="published">Published</option>
                    <option value="rejected">Rejected</option>
                    <option value="resubmitted">Resubmitted</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              </div>

              {filteredProgrammes.length === 0 ? (
                <AdminEmptyState
                  title="No programmes match the selected status"
                  description="Try selecting All Statuses or check back when the university submits programmes."
                />
              ) : (
                <div className="sp-card-box sp-table-wrap" style={{ padding: 0 }}>
                  <table className="sp-table">
                    <thead>
                      <tr>
                        <th>Programme Name</th>
                        <th>Field</th>
                        <th>Qualification Level</th>
                        <th>Duration</th>
                        {isSuperAdmin && <th>Fee (INR)</th>}
                        <th>Status</th>
                        <th>Last Updated</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProgrammes.map((p) => (
                        <tr key={p.id}>
                          <td>
                            <div style={{ fontWeight: 700 }}>{p.title}</div>
                            <small style={{ color: 'var(--sp-muted)' }}>
                              {p.isSampleRecord ? 'Sample Record' : 'Real Record'} · {p.offeringCount} offering(s)
                            </small>
                          </td>
                          <td>{p.field || 'Not Provided'}</td>
                          <td>{p.programmeLevel || p.level || 'Not Provided'}</td>
                          <td>{p.durationMonths} months</td>
                          {isSuperAdmin && <td>₹{Number(p.feeInr || 0).toLocaleString()}</td>}
                          <td><AdminStatusBadge status={p.status} /></td>
                          <td>{formatDate(p.updatedAt)}</td>
                          <td>
                            <div className="sp-btn-row" style={{ marginTop: 0, flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                                onClick={() => setSelectedProgramme(p)}
                              >
                                View
                              </button>
                              {isSuperAdmin && (
                                <>
                                  {['submitted_for_review', 'resubmitted'].includes(p.status) && (
                                    <button
                                      type="button"
                                      className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                                      onClick={() => setProgReviewModal({ course: p, decision: 'under_review', remarks: '' })}
                                    >
                                      Review
                                    </button>
                                  )}
                                  {['submitted_for_review', 'under_review', 'resubmitted'].includes(p.status) && (
                                    <>
                                      <button
                                        type="button"
                                        className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                                        onClick={() => setProgReviewModal({ course: p, decision: 'approved', remarks: '' })}
                                      >
                                        Approve
                                      </button>
                                      <button
                                        type="button"
                                        className="sp-p-btn sp-p-btn--danger sp-p-btn--sm"
                                        onClick={() => setProgReviewModal({ course: p, decision: 'rejected', remarks: '' })}
                                      >
                                        Reject
                                      </button>
                                    </>
                                  )}
                                  {['approved', 'draft'].includes(p.status) && (
                                    <button
                                      type="button"
                                      className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                                      onClick={() => handleProgrammeStatusAction(p, 'publish')}
                                    >
                                      Publish
                                    </button>
                                  )}
                                  {p.status !== 'archived' && (
                                    <button
                                      type="button"
                                      className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                                      onClick={() => handleProgrammeStatusAction(p, 'archive')}
                                    >
                                      Archive
                                    </button>
                                  )}
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {progReviewModal && (
                <form onSubmit={handleProgrammeReviewSubmit} className="sp-card-box" style={{ display: 'grid', gap: '12px' }}>
                  <h4 className="sp-h3" style={{ margin: 0 }}>
                    Programme Review ({formatStatusLabel(progReviewModal.decision)}): {progReviewModal.course.title}
                  </h4>
                  <div className="sp-field">
                    <label htmlFor="prog-review-remarks">
                      Review Remarks {progReviewModal.decision === 'rejected' ? '*' : '(Optional)'}
                    </label>
                    <textarea
                      id="prog-review-remarks"
                      rows={3}
                      required={progReviewModal.decision === 'rejected'}
                      value={progReviewModal.remarks}
                      onChange={(e) => setProgReviewModal((p) => ({ ...p, remarks: e.target.value }))}
                    />
                  </div>
                  <div className="sp-btn-row" style={{ marginTop: 0 }}>
                    <button type="submit" className="sp-p-btn sp-p-btn--primary sp-p-btn--sm">
                      Save Review
                    </button>
                    <button type="button" className="sp-p-btn sp-p-btn--outline sp-p-btn--sm" onClick={() => setProgReviewModal(null)}>
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {selectedProgramme && (
                <div className="sp-card-box sp-admin-detail-panel">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h4 className="sp-h3" style={{ margin: 0 }}>{selectedProgramme.title}</h4>
                    <button type="button" className="sp-p-btn sp-p-btn--outline sp-p-btn--sm" onClick={() => setSelectedProgramme(null)}>
                      Close
                    </button>
                  </div>
                  <span style={{ fontSize: '13px' }}>Slug: {selectedProgramme.slug}</span>
                  <span style={{ fontSize: '13px' }}>Review Remarks: {selectedProgramme.reviewRemarks || 'None'}</span>
                  <strong>Linked Offerings</strong>
                  {offerings.filter((o) => o.courseSlug === selectedProgramme.slug).length === 0 ? (
                    <span style={{ fontSize: '13px', color: 'var(--sp-muted)' }}>No offerings linked to this programme.</span>
                  ) : (
                    <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '13px' }}>
                      {offerings
                        .filter((o) => o.courseSlug === selectedProgramme.slug)
                        .map((o) => (
                          <li key={o.id}>
                            {o.offeringCode} — {o.intakeLabel} ({o.studyMode}) · {o.currency} {Number(o.feeAmount).toLocaleString()} ·{' '}
                            {formatStatusLabel(o.offeringReviewStatus)}
                          </li>
                        ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 6: CANDIDATE APPLICATIONS */}
          {activeTab === 'applications' && (
            <div style={{ display: 'grid', gap: '16px' }}>
              <div className="sp-card-box" style={{ display: 'grid', gap: '12px' }}>
                <h3 className="sp-h3" style={{ margin: 0 }}>Candidate Applications ({filteredApplications.length})</h3>
                <div className="sp-admin-filters-row">
                  <div className="sp-field">
                    <label htmlFor="prof-app-prog">Programme</label>
                    <select id="prof-app-prog" value={appProgFilter} onChange={(e) => setAppProgFilter(e.target.value)}>
                      <option value="all">All Programmes</option>
                      {programmes.map((p) => (
                        <option key={p.slug} value={p.slug}>{p.title}</option>
                      ))}
                    </select>
                  </div>
                  <div className="sp-field">
                    <label htmlFor="prof-app-status">Application Status</label>
                    <select id="prof-app-status" value={appStatusFilter} onChange={(e) => setAppStatusFilter(e.target.value)}>
                      <option value="all">All Statuses</option>
                      <option value="submitted">Submitted</option>
                      <option value="under_review">Under Review</option>
                      <option value="more_info_required">More Info Required</option>
                      <option value="approved">Approved</option>
                      <option value="payment_pending">Payment Pending</option>
                      <option value="enrolled">Enrolled</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </div>
                  <div className="sp-field">
                    <label htmlFor="prof-app-rec">Recommendation Status</label>
                    <select id="prof-app-rec" value={appRecFilter} onChange={(e) => setAppRecFilter(e.target.value)}>
                      <option value="all">All Recommendations</option>
                      <option value="none">No Recommendation</option>
                      <option value="recommend_approve">Recommend Approve</option>
                      <option value="recommend_more_info">Recommend More Info</option>
                      <option value="recommend_reject">Recommend Reject</option>
                    </select>
                  </div>
                  <div className="sp-field">
                    <label htmlFor="prof-app-from">From Date</label>
                    <input id="prof-app-from" type="date" value={appDateFrom} onChange={(e) => setAppDateFrom(e.target.value)} />
                  </div>
                  <div className="sp-field">
                    <label htmlFor="prof-app-to">To Date</label>
                    <input id="prof-app-to" type="date" value={appDateTo} onChange={(e) => setAppDateTo(e.target.value)} />
                  </div>
                </div>
              </div>

              {filteredApplications.length === 0 ? (
                <AdminEmptyState
                  title="No candidate applications found"
                  description="No applications match the selected filters for this university."
                />
              ) : (
                <div className="sp-card-box sp-table-wrap" style={{ padding: 0 }}>
                  <table className="sp-table">
                    <thead>
                      <tr>
                        <th>Candidate Name</th>
                        <th>Application Reference</th>
                        <th>Programme</th>
                        <th>Application Date</th>
                        <th>Final Decision Status</th>
                        <th>Institution Recommendation</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredApplications.map((app) => (
                        <tr key={app.id}>
                          <td>
                            <div style={{ fontWeight: 700 }}>{app.candidateName}</div>
                            <small style={{ color: 'var(--sp-muted)' }}>{app.candidateEmail}</small>
                          </td>
                          <td>{app.referenceId}</td>
                          <td>
                            <div>{app.courseTitle}</div>
                            {app.intakeLabel && <small style={{ color: 'var(--sp-muted)' }}>{app.intakeLabel}</small>}
                          </td>
                          <td>{formatDate(app.submittedAt || app.createdAt)}</td>
                          <td><AdminStatusBadge status={app.status} /></td>
                          <td><AdminStatusBadge status={app.institutionRecommendation || 'none'} /></td>
                          <td>
                            <div className="sp-btn-row" style={{ marginTop: 0, flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                                onClick={() => setSelectedApp(app)}
                              >
                                View
                              </button>
                              {isSuperAdmin && (
                                <button
                                  type="button"
                                  className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                                  onClick={() => setAppDecisionModal({ app, status: 'approved', reviewNote: app.reviewNote || '' })}
                                >
                                  Final Decision
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {selectedApp && (
                <div className="sp-card-box sp-admin-detail-panel">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h4 className="sp-h3" style={{ margin: 0 }}>Application {selectedApp.referenceId}</h4>
                    <button type="button" className="sp-p-btn sp-p-btn--outline sp-p-btn--sm" onClick={() => setSelectedApp(null)}>
                      Close
                    </button>
                  </div>
                  <div className="sp-admin-detail-grid">
                    <div className="sp-admin-detail-card">
                      <strong>Institution Admin Recommendation</strong>
                      <AdminStatusBadge status={selectedApp.institutionRecommendation || 'none'} />
                      <span style={{ fontSize: '13px' }}>
                        Note: {selectedApp.institutionRecommendationNote || 'No recommendation note provided.'}
                      </span>
                    </div>
                    <div className="sp-admin-detail-card">
                      <strong>Super Admin Final Decision</strong>
                      <AdminStatusBadge status={selectedApp.status} />
                      <span style={{ fontSize: '13px' }}>
                        Review Note: {selectedApp.reviewNote || 'No final review note yet.'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {appDecisionModal && isSuperAdmin && (
                <form onSubmit={handleAppDecisionSubmit} className="sp-card-box" style={{ display: 'grid', gap: '12px' }}>
                  <h4 className="sp-h3" style={{ margin: 0 }}>
                    Final Decision for {appDecisionModal.app.referenceId} ({appDecisionModal.app.candidateName})
                  </h4>
                  <div className="sp-field">
                    <label htmlFor="app-final-status">Decision</label>
                    <select
                      id="app-final-status"
                      value={appDecisionModal.status}
                      onChange={(e) => setAppDecisionModal((p) => ({ ...p, status: e.target.value }))}
                    >
                      <option value="under_review">Under Review</option>
                      <option value="more_info_required">Request More Info</option>
                      <option value="approved">Approve</option>
                      <option value="rejected">Reject</option>
                    </select>
                  </div>
                  <div className="sp-field">
                    <label htmlFor="app-final-note">Review Note</label>
                    <textarea
                      id="app-final-note"
                      rows={3}
                      value={appDecisionModal.reviewNote}
                      onChange={(e) => setAppDecisionModal((p) => ({ ...p, reviewNote: e.target.value }))}
                    />
                  </div>
                  <div className="sp-btn-row" style={{ marginTop: 0 }}>
                    <button type="submit" className="sp-p-btn sp-p-btn--primary sp-p-btn--sm">
                      Save Final Decision
                    </button>
                    <button type="button" className="sp-p-btn sp-p-btn--outline sp-p-btn--sm" onClick={() => setAppDecisionModal(null)}>
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* TAB 7: ENROLMENTS */}
          {activeTab === 'enrolments' && (
            <div style={{ display: 'grid', gap: '16px' }}>
              <div className="sp-card-box">
                <h3 className="sp-h3" style={{ margin: 0 }}>Confirmed Enrolments ({enrolments.length})</h3>
                <small style={{ color: 'var(--sp-muted)' }}>
                  Actual enrolment records belonging strictly to programmes of {uni.name}.
                </small>
              </div>
              {enrolments.length === 0 ? (
                <AdminEmptyState
                  title="No enrolments recorded"
                  description="No candidates have confirmed enrolments for this university yet."
                />
              ) : (
                <div className="sp-card-box sp-table-wrap" style={{ padding: 0 }}>
                  <table className="sp-table">
                    <thead>
                      <tr>
                        <th>Candidate</th>
                        <th>Programme</th>
                        <th>Enrolment Reference</th>
                        <th>Enrolment Date</th>
                        <th>Enrolment Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {enrolments.map((enr) => (
                        <tr key={enr.id}>
                          <td>
                            <div style={{ fontWeight: 700 }}>{enr.candidateName}</div>
                            <small style={{ color: 'var(--sp-muted)' }}>{enr.candidateEmail}</small>
                          </td>
                          <td>
                            <div>{enr.courseTitle}</div>
                            {enr.intakeLabel && <small style={{ color: 'var(--sp-muted)' }}>{enr.intakeLabel}</small>}
                          </td>
                          <td>{enr.enrollmentNumber}</td>
                          <td>{formatDate(enr.enrolledAt)}</td>
                          <td><AdminStatusBadge status={enr.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 8: ACTIVITY & HISTORY */}
          {activeTab === 'activity' && (
            <div style={{ display: 'grid', gap: '16px' }}>
              <div className="sp-card-box">
                <h3 className="sp-h3" style={{ margin: 0 }}>Activity &amp; History ({activityLog.length})</h3>
                <small style={{ color: 'var(--sp-muted)' }}>
                  Chronological audit log for {uni.name} and its linked records.
                </small>
              </div>
              {activityLog.length === 0 ? (
                <AdminEmptyState
                  title="No activity history recorded"
                  description="Audit events will appear here as actions are performed on this university."
                />
              ) : (
                <div className="sp-card-box sp-table-wrap" style={{ padding: 0 }}>
                  <table className="sp-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Actor</th>
                        <th>Action</th>
                        <th>Target</th>
                        <th>Status</th>
                        <th>Details / Remarks</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activityLog.map((ev) => (
                        <tr key={ev.id}>
                          <td>{formatDateTime(ev.createdAt)}</td>
                          <td>
                            <div>{ev.actorEmail}</div>
                            <small style={{ color: 'var(--sp-muted)' }}>{ev.actorRole}</small>
                          </td>
                          <td><strong>{ev.action}</strong></td>
                          <td>{ev.targetType} ({ev.targetId})</td>
                          <td><AdminStatusBadge status={ev.status === 'success' ? 'active' : 'pending'} label={ev.status} /></td>
                          <td style={{ fontSize: '12px', color: 'var(--sp-muted)' }}>
                            {ev.details ? JSON.stringify(ev.details) : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </PortalLayout>
  );
}
