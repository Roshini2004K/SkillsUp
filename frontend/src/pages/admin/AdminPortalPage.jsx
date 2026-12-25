import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Award,
  BarChart3,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  FileCheck2,
  GraduationCap,
  LayoutDashboard,
  MailPlus,
  ShieldCheck,
  X,
} from 'lucide-react';
import PortalLayout from '../../components/portal/PortalLayout';
import { usePlatform } from '../../context/PlatformContext';
import { adminActionApi, fetchAdminOverviewApi } from '../../api/backendApi';
import { usePublishedCourses } from '../../services/domainServices';
import { AdminDashboardSection } from '../../components/admin/AdminDashboardSection';
import { AdminUsersSection } from '../../components/admin/AdminUsersSection';
import { AdminUniversitiesSection } from '../../components/admin/AdminUniversitiesSection';
import { AdminPartnerInvitationsSection } from '../../components/admin/AdminPartnerInvitationsSection';
import { AdminVerificationSection } from '../../components/admin/AdminVerificationSection';
import { AdminProgrammesSection } from '../../components/admin/AdminProgrammesSection';
import { AdminOfferingsSection } from '../../components/admin/AdminOfferingsSection';
import { AdminAdmissionsSection } from '../../components/admin/AdminAdmissionsSection';
import { AdminPaymentsSection } from '../../components/admin/AdminPaymentsSection';
import { AdminReceiptsSection } from '../../components/admin/AdminReceiptsSection';
import { AdminEnrolmentsSection } from '../../components/admin/AdminEnrolmentsSection';
import { AdminReportsSection } from '../../components/admin/AdminReportsSection';
import { AdminSecuritySection } from '../../components/admin/AdminSecuritySection';

export function AdminPortalPage() {
  const { user } = usePlatform();
  const isSuperAdmin = Boolean(user?.isSuperAdmin && user?.role === 'admin');
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [data, setData] = useState(null);
  const [tab, setTab] = useState(() => searchParams.get('tab') || 'dashboard');
  const [subTabs, setSubTabs] = useState({
    programmes: 'programmes',
    payments: isSuperAdmin ? 'payments' : 'enrolments',
    security: 'security',
  });
  const [sectionFilters, setSectionFilters] = useState({});
  const [selectedUniversityId, setSelectedUniversityId] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const { courses } = usePublishedCourses();
  const [certForm, setCertForm] = useState({
    certificateCode: '',
    recipientName: '',
    courseSlug: '',
    issuedDate: new Date().toISOString().slice(0, 10),
  });

  useEffect(() => {
    if (!certForm.courseSlug && courses.length > 0) {
      setCertForm((prev) => ({ ...prev, courseSlug: courses[0].slug }));
    }
  }, [courses, certForm.courseSlug]);

  useEffect(() => {
    if (!isSuperAdmin && subTabs.payments !== 'enrolments') {
      setSubTabs((prev) => ({ ...prev, payments: 'enrolments' }));
    }
  }, [isSuperAdmin, subTabs.payments]);

  const loadOverview = useCallback(async () => {
    setError('');
    try {
      const res = await fetchAdminOverviewApi();
      setData(res);
    } catch (err) {
      setError(err?.message || 'Unable to load admin operations data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    if (paramTab && paramTab !== tab) {
      setTab(paramTab);
    }
  }, [searchParams]);

  const handleNavigate = (nextTab, filterOptions = {}) => {
    setTab(nextTab);
    setSearchParams(nextTab === 'dashboard' ? {} : { tab: nextTab }, { replace: true });
    if (filterOptions && typeof filterOptions === 'object') {
      if (filterOptions.subTab) {
        setSubTabs((prev) => ({ ...prev, [nextTab]: filterOptions.subTab }));
      }
      if (filterOptions.selectedUniversityId) {
        setSelectedUniversityId(filterOptions.selectedUniversityId);
      } else if (nextTab !== 'universities') {
        setSelectedUniversityId('');
      }
      setSectionFilters((prev) => ({ ...prev, [nextTab]: filterOptions }));
    }
  };

  const handleLeadStatus = async (referenceId, status) => {
    setNotice('');
    setError('');
    try {
      await adminActionApi({
        action: 'update_lead_status',
        referenceId,
        status,
      });
      setNotice(`Lead ${referenceId} updated to ${status}.`);
      await loadOverview();
    } catch (err) {
      setError(err?.message || 'Failed to update lead status.');
    }
  };

  const handleIssueCert = async (e) => {
    e.preventDefault();
    setNotice('');
    setError('');
    try {
      const res = await adminActionApi({
        action: 'issue_certificate',
        ...certForm,
      });
      setNotice(`Certificate ${res?.certificate?.certificateCode || certForm.certificateCode} issued.`);
      setCertForm((prev) => ({ ...prev, certificateCode: '', recipientName: '' }));
      await loadOverview();
    } catch (err) {
      setError(err?.message || 'Failed to issue certificate.');
    }
  };

  const metrics = data?.metrics || {};
  const counts = data?.counts || {};

  const navItems = [
    {
      id: 'dashboard',
      label: 'Overview',
      icon: <LayoutDashboard size={16} />,
      active: tab === 'dashboard',
      onClick: () => handleNavigate('dashboard'),
    },
    {
      id: 'universities',
      label: 'Universities',
      icon: <Building2 size={16} />,
      active: tab === 'universities',
      badge: metrics.totalUniversities ?? metrics.totalPartnerUniversities ?? 0,
      onClick: () => handleNavigate('universities'),
    },
    {
      id: 'invitations',
      label: 'Institution Admin Accounts & Invitations',
      icon: <MailPlus size={16} />,
      active: tab === 'invitations',
      badge: metrics.totalInstitutionAdmins || 0,
      onClick: () => handleNavigate('invitations'),
    },
    {
      id: 'verification',
      label: 'University Verification',
      icon: <FileCheck2 size={16} />,
      active: tab === 'verification',
      badge: metrics.pendingVerificationUniversities || 0,
      onClick: () => handleNavigate('verification'),
    },
    {
      id: 'programmes',
      label: 'Programme Approvals',
      icon: <GraduationCap size={16} />,
      active: tab === 'programmes',
      badge: metrics.totalProgrammes || 0,
      onClick: () => handleNavigate('programmes'),
    },
    {
      id: 'applications',
      label: 'Candidate Applications',
      icon: <ClipboardCheck size={16} />,
      active: tab === 'applications',
      badge: metrics.applicationsAwaitingReview || 0,
      onClick: () => handleNavigate('applications'),
    },
    ...(isSuperAdmin
      ? [
          {
            id: 'payments',
            label: 'Payments & Receipts',
            icon: <CreditCard size={16} />,
            active: tab === 'payments',
            badge: metrics.paymentsAwaitingVerification || 0,
            onClick: () => handleNavigate('payments'),
          },
        ]
      : []),
    {
      id: 'enrolments',
      label: 'Enrolments',
      icon: <Award size={16} />,
      active: tab === 'enrolments',
      badge: metrics.confirmedEnrolments || 0,
      onClick: () => handleNavigate('enrolments'),
    },
    {
      id: 'reports',
      label: 'Reports',
      icon: <BarChart3 size={16} />,
      active: tab === 'reports',
      onClick: () => handleNavigate('reports'),
    },
    {
      id: 'security',
      label: 'Admin Security / Settings',
      icon: <ShieldCheck size={16} />,
      active: tab === 'security',
      onClick: () => handleNavigate('security'),
    },
  ];

  return (
    <PortalLayout
      title={isSuperAdmin ? 'SkillsPath Super Admin Console' : 'Admissions & Operations Console'}
      subtitle="Manage partner universities, institution invitations, verification, candidate applications, programmes, payments, and enrolments."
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
              onClick={() => loadOverview()}
            >
              Retry
            </button>
            <button
              type="button"
              onClick={() => setError('')}
              aria-label="Dismiss error"
              style={{ background: 'transparent', border: 0, color: 'inherit', cursor: 'pointer', padding: '2px' }}
            >
              <X size={16} />
            </button>
          </div>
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
        <div className="sp-card-box" style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--sp-muted)' }}>
          Loading administrator console...
        </div>
      ) : (
        <>
          {tab === 'dashboard' && (
            <AdminDashboardSection
              isSuperAdmin={isSuperAdmin}
              dashboard={{
                metrics: data?.metrics,
                partnershipStatusBreakdown: data?.partnershipStatusBreakdown,
                verificationProgressBreakdown: data?.verificationProgressBreakdown,
                programmeApprovalBreakdown: data?.programmeApprovalBreakdown,
                applicationStatusBreakdown: data?.applicationStatusBreakdown,
                enrolmentsByMonth: data?.enrolmentsByMonth,
                pendingActions: data?.pendingActions,
                recentActivity: data?.recentActivity,
              }}
              financialSummary={data?.financialSummary || null}
              onNavigateTab={handleNavigate}
            />
          )}

          {tab === 'universities' && (
            <AdminUniversitiesSection
              isSuperAdmin={isSuperAdmin}
              onError={setError}
              onNotice={setNotice}
              onDataChanged={loadOverview}
              initialFilter={sectionFilters.universities || {}}
              initialSelectedId={selectedUniversityId}
            />
          )}

          {tab === 'invitations' && (
            <AdminPartnerInvitationsSection
              isSuperAdmin={isSuperAdmin}
              onError={setError}
              onNotice={setNotice}
              onDataChanged={loadOverview}
              initialFilter={sectionFilters.invitations || {}}
            />
          )}

          {tab === 'verification' && (
            <AdminVerificationSection
              isSuperAdmin={isSuperAdmin}
              onError={setError}
              onNotice={setNotice}
              onDataChanged={loadOverview}
              onOpenUniversity={(univId) => navigate(`/admin/universities/${encodeURIComponent(univId)}`)}
              initialFilter={sectionFilters.verification || {}}
            />
          )}

          {tab === 'applications' && (
            <AdminAdmissionsSection
              isSuperAdmin={isSuperAdmin}
              applications={data?.applications || []}
              onError={setError}
              onNotice={setNotice}
              onRefresh={loadOverview}
              initialFilter={sectionFilters.applications || {}}
            />
          )}

          {tab === 'programmes' && (
            <div>
              <div className="sp-admin-subtabs" role="tablist" aria-label="Programme management sections">
                <button
                  type="button"
                  role="tab"
                  aria-selected={subTabs.programmes === 'programmes'}
                  className={`sp-admin-subtab-btn${subTabs.programmes === 'programmes' ? ' is-active' : ''}`}
                  onClick={() => setSubTabs((p) => ({ ...p, programmes: 'programmes' }))}
                >
                  Programmes ({metrics.totalProgrammes || 0})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={subTabs.programmes === 'offerings'}
                  className={`sp-admin-subtab-btn${subTabs.programmes === 'offerings' ? ' is-active' : ''}`}
                  onClick={() => setSubTabs((p) => ({ ...p, programmes: 'offerings' }))}
                >
                  Intakes &amp; Offerings ({metrics.totalProgrammeOfferings || 0})
                </button>
              </div>
              {subTabs.programmes === 'programmes' ? (
                <AdminProgrammesSection
                  mode="admin"
                  initialStatusFilter={sectionFilters.programmes?.status || 'all'}
                  canEdit={isSuperAdmin}
                  onError={setError}
                  onNotice={setNotice}
                  onDataChanged={loadOverview}
                />
              ) : (
                <AdminOfferingsSection
                  isSuperAdmin={isSuperAdmin}
                  onError={setError}
                  onNotice={setNotice}
                  onDataChanged={loadOverview}
                />
              )}
            </div>
          )}

          {tab === 'payments' && isSuperAdmin && (
            <div>
              <div className="sp-admin-subtabs" role="tablist" aria-label="Payments and receipts sections">
                <button
                  type="button"
                  role="tab"
                  aria-selected={subTabs.payments === 'payments'}
                  className={`sp-admin-subtab-btn${subTabs.payments === 'payments' ? ' is-active' : ''}`}
                  onClick={() => setSubTabs((p) => ({ ...p, payments: 'payments' }))}
                >
                  Payments ({metrics.paymentsAwaitingVerification || 0} pending)
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={subTabs.payments === 'receipts'}
                  className={`sp-admin-subtab-btn${subTabs.payments === 'receipts' ? ' is-active' : ''}`}
                  onClick={() => setSubTabs((p) => ({ ...p, payments: 'receipts' }))}
                >
                  Receipts ({counts.receipts ?? (data?.receipts?.length || 0)})
                </button>
              </div>
              {subTabs.payments === 'receipts' ? (
                <AdminReceiptsSection
                  initialReceipts={data?.receipts || []}
                  onError={setError}
                  onNotice={setNotice}
                  onRefresh={loadOverview}
                />
              ) : (
                <AdminPaymentsSection
                  payments={data?.payments || []}
                  unpaidApprovedApplications={data?.unpaidApprovedApplications || []}
                  onError={setError}
                  onNotice={setNotice}
                  onRefresh={loadOverview}
                />
              )}
            </div>
          )}

          {tab === 'enrolments' && (
            <AdminEnrolmentsSection
              isSuperAdmin={isSuperAdmin}
              enrollments={data?.enrollments || []}
              entitlements={isSuperAdmin ? data?.entitlements || [] : []}
              onError={setError}
              onNotice={setNotice}
              onRefresh={loadOverview}
            />
          )}

          {tab === 'reports' && (
            <AdminReportsSection
              isSuperAdmin={isSuperAdmin}
              reports={data?.reports || {}}
              applicationStatusBreakdown={data?.applicationStatusBreakdown || {}}
              financialSummary={isSuperAdmin ? data?.financialSummary || null : null}
            />
          )}

          {tab === 'security' && (
            <div>
              <div className="sp-admin-subtabs" role="tablist" aria-label="Security and settings sections">
                <button
                  type="button"
                  role="tab"
                  aria-selected={subTabs.security === 'security'}
                  className={`sp-admin-subtab-btn${subTabs.security === 'security' ? ' is-active' : ''}`}
                  onClick={() => setSubTabs((p) => ({ ...p, security: 'security' }))}
                >
                  Security &amp; Audit
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={subTabs.security === 'users'}
                  className={`sp-admin-subtab-btn${subTabs.security === 'users' ? ' is-active' : ''}`}
                  onClick={() => setSubTabs((p) => ({ ...p, security: 'users' }))}
                >
                  User Accounts ({metrics.totalUsers || 0})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={subTabs.security === 'leads'}
                  className={`sp-admin-subtab-btn${subTabs.security === 'leads' ? ' is-active' : ''}`}
                  onClick={() => setSubTabs((p) => ({ ...p, security: 'leads' }))}
                >
                  Leads &amp; Certificates
                </button>
              </div>

              {subTabs.security === 'security' && (
                <AdminSecuritySection
                  user={user}
                  recentActivity={data?.recentActivity || []}
                  onError={setError}
                  onNotice={setNotice}
                />
              )}

              {subTabs.security === 'users' && (
                <AdminUsersSection
                  isSuperAdmin={isSuperAdmin}
                  onError={setError}
                  onNotice={setNotice}
                />
              )}

              {subTabs.security === 'leads' && (
                <div style={{ display: 'grid', gap: '18px' }}>
                  <div className="sp-card-box sp-table-wrap">
                    <h2 className="sp-h3" style={{ marginBottom: '10px' }}>
                      Advisor Leads ({counts.leads ?? 0})
                    </h2>
                    <table className="sp-table">
                      <thead>
                        <tr>
                          <th>Ref</th>
                          <th>Name</th>
                          <th>Email / Phone</th>
                          <th>Programme</th>
                          <th>Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(data?.leads || []).map((lead) => (
                          <tr key={lead.reference_id}>
                            <td>{lead.reference_id}</td>
                            <td>{lead.full_name}</td>
                            <td>
                              {lead.email}
                              <br />
                              <small>{lead.phone}</small>
                            </td>
                            <td>{lead.programme_label}</td>
                            <td>{lead.status}</td>
                            <td>
                              <select
                                aria-label={`Status for ${lead.reference_id}`}
                                value={lead.status}
                                onChange={(e) => handleLeadStatus(lead.reference_id, e.target.value)}
                              >
                                <option value="new">new</option>
                                <option value="contacted">contacted</option>
                                <option value="qualified">qualified</option>
                                <option value="closed">closed</option>
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {isSuperAdmin && (
                    <form onSubmit={handleIssueCert} className="sp-card-box" style={{ display: 'grid', gap: '12px' }}>
                      <h2 className="sp-h3">Issue Verifiable Certificate ({counts.certificates ?? 0})</h2>
                      <div className="sp-grid-2">
                        <div className="sp-field">
                          <label htmlFor="cert-code">Certificate Code</label>
                          <input
                            id="cert-code"
                            required
                            placeholder="e.g. SP-2026-0001"
                            value={certForm.certificateCode}
                            onChange={(e) => setCertForm((p) => ({ ...p, certificateCode: e.target.value }))}
                          />
                        </div>
                        <div className="sp-field">
                          <label htmlFor="cert-name">Recipient Name</label>
                          <input
                            id="cert-name"
                            required
                            placeholder="Full Name"
                            value={certForm.recipientName}
                            onChange={(e) => setCertForm((p) => ({ ...p, recipientName: e.target.value }))}
                          />
                        </div>
                        <div className="sp-field">
                          <label htmlFor="cert-course">Programme</label>
                          <select
                            id="cert-course"
                            value={certForm.courseSlug}
                            onChange={(e) => setCertForm((p) => ({ ...p, courseSlug: e.target.value }))}
                          >
                            {courses.map((c) => (
                              <option key={c.slug} value={c.slug}>
                                {c.title}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="sp-field">
                          <label htmlFor="cert-date">Issued Date</label>
                          <input
                            id="cert-date"
                            type="date"
                            value={certForm.issuedDate}
                            onChange={(e) => setCertForm((p) => ({ ...p, issuedDate: e.target.value }))}
                          />
                        </div>
                      </div>
                      <div>
                        <button type="submit" className="sp-p-btn sp-p-btn--primary sp-p-btn--sm">
                          Issue Certificate
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="sp-card-box sp-table-wrap">
                    <table className="sp-table">
                      <thead>
                        <tr>
                          <th>Code</th>
                          <th>Recipient</th>
                          <th>Course</th>
                          <th>Issued Date</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(data?.certificates || []).map((c) => (
                          <tr key={c.certificateCode}>
                            <td>{c.certificateCode}</td>
                            <td>{c.recipientName}</td>
                            <td>{c.courseTitle}</td>
                            <td>{c.issuedDate}</td>
                            <td>{c.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </PortalLayout>
  );
}
