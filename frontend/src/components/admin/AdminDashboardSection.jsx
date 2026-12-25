import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BadgeCheck,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  CreditCard,
  FileText,
  GraduationCap,
  ShieldCheck,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import {
  DonutChartCard,
  HorizontalBarChartCard,
  VerticalBarChartCard,
} from './AdminCharts';
import { AdminStatusBadge, formatStatusLabel } from './AdminShared';

function formatMonthLabel(ym) {
  if (!ym || !/^\d{4}-\d{2}$/.test(ym)) return ym || '—';
  const [y, m] = ym.split('-');
  const d = new Date(Number(y), Number(m) - 1, 1);
  return d.toLocaleDateString(undefined, { month: 'short', year: '2-digit' });
}

function formatActivityLabel(ev) {
  if (ev?.details?.summary) return ev.details.summary;
  const raw = String(ev?.eventType || 'activity');
  return raw
    .replace(/^admin\./, '')
    .replace(/^institution\./, '')
    .replace(/[._]/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function AdminDashboardSection({
  isSuperAdmin = false,
  dashboard,
  financialSummary = null,
  onNavigateTab,
}) {
  const metrics = dashboard?.metrics || {};
  const statusBreakdown = dashboard?.applicationStatusBreakdown || {};
  const partnershipBreakdown = dashboard?.partnershipStatusBreakdown || {};
  const verificationBreakdown = dashboard?.verificationProgressBreakdown || {};
  const programmeBreakdown = dashboard?.programmeApprovalBreakdown || {};
  const enrolmentsByMonth = dashboard?.enrolmentsByMonth || [];
  const pendingApps = dashboard?.pendingActions?.applicationsAwaitingReview || [];
  const pendingPayments = isSuperAdmin
    ? dashboard?.pendingActions?.paymentsAwaitingVerification || []
    : [];
  const pendingDocsCount = dashboard?.pendingActions?.pendingDocumentsCount ?? 0;
  const recentActivity = isSuperAdmin ? dashboard?.recentActivity || [] : [];
  const currencyTotals = isSuperAdmin ? financialSummary?.byCurrency || [] : [];

  const partnershipSegments = [
    { key: 'active', label: 'Active Partnerships', value: partnershipBreakdown.active ?? 0, color: '#16A34A' },
    { key: 'provisional', label: 'Pending Partnerships', value: partnershipBreakdown.provisional ?? 0, color: '#D97706' },
    { key: 'paused', label: 'Suspended Partnerships', value: partnershipBreakdown.paused ?? 0, color: '#DC2626' },
    ...(Number(partnershipBreakdown.archived || 0) > 0
      ? [{ key: 'archived', label: 'Terminated', value: partnershipBreakdown.archived, color: '#64748B' }]
      : []),
  ];

  const verificationItems = [
    { key: 'not_submitted', label: 'Not Submitted', value: verificationBreakdown.not_submitted ?? 0, color: '#64748B' },
    { key: 'pending_review', label: 'Pending Review', value: verificationBreakdown.pending_review ?? 0, color: '#D97706' },
    { key: 'verified', label: 'Verified', value: verificationBreakdown.verified ?? 0, color: '#16A34A' },
    { key: 'rejected', label: 'Rejected', value: verificationBreakdown.rejected ?? 0, color: '#DC2626' },
  ];

  const programmePipelineItems = [
    { key: 'draft', label: 'Draft', value: programmeBreakdown.draft ?? 0, color: '#64748B' },
    { key: 'submitted_for_review', label: 'Submitted', value: programmeBreakdown.submitted_for_review ?? 0, color: '#2563EB' },
    { key: 'under_review', label: 'Under Review', value: programmeBreakdown.under_review ?? 0, color: '#7C3AED' },
    { key: 'approved', label: 'Approved', value: programmeBreakdown.approved ?? 0, color: '#0D9488' },
    { key: 'published', label: 'Published', value: programmeBreakdown.published ?? 0, color: '#16A34A' },
    { key: 'rejected', label: 'Rejected', value: programmeBreakdown.rejected ?? 0, color: '#DC2626' },
  ];

  const statusEntries = Object.entries(statusBreakdown);
  const applicationChartItems = statusEntries.map(([st, cnt]) => ({
    key: st,
    label: formatStatusLabel(st),
    value: Number(cnt) || 0,
    color:
      st === 'enrolled' || st === 'approved'
        ? '#16A34A'
        : st === 'rejected' || st === 'withdrawn'
          ? '#DC2626'
          : st === 'submitted' || st === 'under_review'
            ? '#5B35F0'
            : '#D97706',
  }));

  const enrolmentChartItems = enrolmentsByMonth.map((row) => ({
    key: row.month,
    label: formatMonthLabel(row.month),
    value: Number(row.count) || 0,
    color: '#5B35F0',
  }));

  const metricCards = [
    {
      label: 'Total Universities',
      value: metrics.totalUniversities ?? 0,
      sub: `${metrics.totalPartnerUniversities ?? 0} active partner institutions`,
      tab: 'universities',
      filter: {},
      icon: <Building2 size={17} />,
    },
    {
      label: 'Verified Universities',
      value: metrics.verifiedUniversities ?? 0,
      sub: 'Documents & onboarding verified',
      tab: 'verification',
      filter: { verificationStatus: 'verified' },
      icon: <ShieldCheck size={17} />,
    },
    {
      label: 'Pending Verification',
      value: metrics.pendingVerificationUniversities ?? 0,
      sub: 'Awaiting documents or review',
      tab: 'verification',
      filter: { verificationStatus: 'pending_verification' },
      icon: <Clock size={17} />,
    },
    {
      label: 'Active Institution Admins',
      value: metrics.activeInstitutionAdmins ?? metrics.totalInstitutionAdmins ?? 0,
      sub: `${metrics.totalInstitutionAdmins ?? 0} total provisioned`,
      tab: 'invitations',
      filter: { status: 'active' },
      icon: <Users size={17} />,
    },
    {
      label: 'Total Applications',
      value: metrics.totalApplications ?? 0,
      sub: 'Across all programmes',
      tab: 'applications',
      filter: { status: 'all' },
      icon: <FileText size={17} />,
    },
    {
      label: 'Applications Awaiting Review',
      value: metrics.applicationsAwaitingReview ?? 0,
      sub: 'Submitted or under review',
      tab: 'applications',
      filter: { status: 'submitted' },
      icon: <ClipboardCheck size={17} />,
    },
    ...(isSuperAdmin
      ? [
          {
            label: 'Successful Payments',
            value: metrics.successfulVerifiedPayments ?? 0,
            sub: `${metrics.paymentsAwaitingVerification ?? 0} awaiting verification`,
            tab: 'payments',
            filter: { subTab: 'payments' },
            icon: <CreditCard size={17} />,
          },
        ]
      : []),
    {
      label: 'Enrolled Candidates',
      value: metrics.enrolledCandidates ?? metrics.confirmedEnrolments ?? 0,
      sub: `${metrics.confirmedEnrolments ?? 0} confirmed enrolments`,
      tab: 'enrolments',
      filter: {},
      icon: <BadgeCheck size={17} />,
    },
  ];

  const openOfferings = metrics.openDeadlineOfferings;
  const expiredOfferings = metrics.expiredOfferings ?? 0;
  const incompleteUnivs = metrics.incompleteUniversitiesCount ?? 0;
  const hasHealthAlert =
    (typeof openOfferings === 'number' && openOfferings === 0) ||
    expiredOfferings > 0 ||
    incompleteUnivs > 0;

  return (
    <div className="sp-admin-stack">
      <section className="sp-admin-hero" aria-label="Operations overview">
        <div className="sp-admin-hero-copy">
          <span className="sp-admin-hero-eyebrow">
            <ShieldCheck size={13} />
            <span>{isSuperAdmin ? 'Super Admin Operations' : 'Admissions & Operations'}</span>
          </span>
          <h2 className="sp-admin-hero-title">Platform Command Center</h2>
          <p className="sp-admin-hero-sub">
            {metrics.applicationsAwaitingReview ?? 0} application
            {(metrics.applicationsAwaitingReview ?? 0) === 1 ? '' : 's'} awaiting review
            {isSuperAdmin
              ? ` · ${metrics.paymentsAwaitingVerification ?? 0} payment${(metrics.paymentsAwaitingVerification ?? 0) === 1 ? '' : 's'} pending verification`
              : ''}
            {` · ${metrics.confirmedEnrolments ?? 0} confirmed enrolment${(metrics.confirmedEnrolments ?? 0) === 1 ? '' : 's'}`}
          </p>
        </div>

        <div className="sp-admin-hero-actions">
          <button
            type="button"
            className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
            onClick={() => onNavigateTab('applications', { status: 'submitted' })}
          >
            <ClipboardCheck size={15} />
            <span>Review Applications</span>
          </button>
          {isSuperAdmin && (
            <button
              type="button"
              className="sp-p-btn sp-p-btn--outline sp-p-btn--sm sp-admin-hero-btn-ghost"
              onClick={() => onNavigateTab('payments', { subTab: 'payments' })}
            >
              <CreditCard size={15} />
              <span>Verify Payments</span>
            </button>
          )}
          <button
            type="button"
            className="sp-p-btn sp-p-btn--outline sp-p-btn--sm sp-admin-hero-btn-ghost"
            onClick={() => onNavigateTab('programmes', { subTab: 'offerings' })}
          >
            <GraduationCap size={15} />
            <span>Manage Programmes</span>
          </button>
        </div>
      </section>

      {hasHealthAlert && (
        <div className="sp-admin-alert" role="status">
          <div className="sp-admin-alert-body">
            <div className="sp-admin-alert-icon" aria-hidden="true">
              <AlertTriangle size={18} />
            </div>
            <div>
              <strong className="sp-admin-alert-title">Platform Operations Attention Required</strong>
              <span className="sp-admin-alert-text">
                {openOfferings === 0
                  ? 'No active programme offerings have an open application deadline. '
                  : ''}
                {expiredOfferings > 0
                  ? `${expiredOfferings} active offering(s) have passed their application deadline. `
                  : ''}
                {incompleteUnivs > 0
                  ? `${incompleteUnivs} institution profile(s) are missing official phone, website, or physical address.`
                  : ''}
              </span>
            </div>
          </div>
          <div className="sp-admin-alert-actions">
            {(openOfferings === 0 || expiredOfferings > 0) && (
              <button
                type="button"
                className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                onClick={() => onNavigateTab('programmes', { subTab: 'offerings' })}
              >
                Renew Offerings
              </button>
            )}
            {incompleteUnivs > 0 && (
              <button
                type="button"
                className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                onClick={() => onNavigateTab('universities')}
              >
                Review Institutions
              </button>
            )}
          </div>
        </div>
      )}

      <div className="sp-admin-kpi-grid">
        {metricCards.map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={() => onNavigateTab(card.tab, card.filter || {})}
            className="sp-admin-kpi-card"
          >
            <div className="sp-admin-kpi-top">
              <span className="sp-admin-kpi-label">{card.label}</span>
              <span className="sp-admin-kpi-icon" aria-hidden="true">
                {card.icon}
              </span>
            </div>
            <div className="sp-admin-kpi-value">{card.value}</div>
            <div className="sp-admin-kpi-foot">
              <span>{card.sub || 'View details'}</span>
              <ArrowUpRight size={15} className="sp-admin-kpi-arrow" aria-hidden="true" />
            </div>
          </button>
        ))}
      </div>

      {isSuperAdmin && (
        <div className="sp-admin-charts-grid">
          <DonutChartCard
            id="chart-partnership-status"
            title="University Partnership Status"
            subtitle="Active, pending and suspended institutions"
            icon={<Building2 size={16} />}
            segments={partnershipSegments}
            totalLabel="Universities"
            emptyText="No partner universities yet"
            onSegmentClick={(seg) =>
              onNavigateTab('universities', { partnershipStatus: seg.key })
            }
            action={
              <button
                type="button"
                className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                onClick={() => onNavigateTab('universities')}
              >
                Manage
              </button>
            }
          />

          <HorizontalBarChartCard
            id="chart-verification-progress"
            title="University Verification Progress"
            subtitle="Document & onboarding verification stages"
            icon={<ShieldCheck size={16} />}
            items={verificationItems}
            emptyText="No verification records yet"
            onBarClick={(item) =>
              onNavigateTab('verification', { verificationStatus: item.key })
            }
            action={
              <button
                type="button"
                className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                onClick={() => onNavigateTab('verification')}
              >
                Review
              </button>
            }
          />

          <VerticalBarChartCard
            id="chart-programme-pipeline"
            title="Programme Approval Pipeline"
            subtitle="Current workflow stage across all programmes"
            icon={<GraduationCap size={16} />}
            items={programmePipelineItems}
            emptyText="No programmes created yet"
            onBarClick={(item) =>
              onNavigateTab('programmes', { subTab: 'programmes', status: item.key })
            }
            action={
              <button
                type="button"
                className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                onClick={() => onNavigateTab('programmes', { subTab: 'programmes' })}
              >
                Programmes
              </button>
            }
          />

          <VerticalBarChartCard
            id="chart-application-overview"
            title="Candidate Application Overview"
            subtitle="Live distribution by application status"
            icon={<ClipboardCheck size={16} />}
            items={applicationChartItems}
            emptyText="No applications recorded yet"
            onBarClick={(item) =>
              onNavigateTab('applications', { status: item.key })
            }
            action={
              <button
                type="button"
                className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                onClick={() => onNavigateTab('applications')}
              >
                Open Applications
              </button>
            }
          />

          <VerticalBarChartCard
            id="chart-enrolment-overview"
            title="Enrolment Overview"
            subtitle="Confirmed enrolments grouped by month"
            icon={<TrendingUp size={16} />}
            items={enrolmentChartItems}
            emptyText="No confirmed enrolments yet"
            onBarClick={() => onNavigateTab('enrolments')}
            action={
              <button
                type="button"
                className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                onClick={() => onNavigateTab('enrolments')}
              >
                View Enrolments
              </button>
            }
            wide
          />
        </div>
      )}

      {!isSuperAdmin && (
        <VerticalBarChartCard
          id="admin-admission-overview"
          title="Admission Status Overview"
          subtitle="Live distribution by application status"
          icon={<ClipboardCheck size={16} />}
          items={applicationChartItems}
          emptyText="No applications recorded yet"
          onBarClick={(item) => onNavigateTab('applications', { status: item.key })}
          action={
            <button
              type="button"
              className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
              onClick={() => onNavigateTab('applications')}
            >
              Open Applications
            </button>
          }
        />
      )}

      {isSuperAdmin && (
        <section className="sp-card-box" aria-labelledby="admin-payment-overview">
          <div className="sp-admin-section-head">
            <div className="sp-admin-section-title-wrap">
              <span className="sp-admin-section-icon" aria-hidden="true">
                <Wallet size={16} />
              </span>
              <h2 id="admin-payment-overview" className="sp-h3" style={{ margin: 0 }}>
                Payment Overview (Super Admin)
              </h2>
            </div>
            <button
              type="button"
              className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
              onClick={() => onNavigateTab('payments', { subTab: 'receipts' })}
            >
              View Receipts
            </button>
          </div>
          {currencyTotals.length === 0 ? (
            <div className="sp-admin-empty">No payment transactions recorded yet.</div>
          ) : (
            <div className="sp-admin-list">
              {currencyTotals.map((row) => (
                <div key={row.currency} className="sp-admin-currency-row">
                  <div>
                    <strong style={{ fontSize: '14px', color: 'var(--sp-ink)' }}>{row.currency}</strong>{' '}
                    <small style={{ color: 'var(--sp-muted)', fontSize: '12.5px' }}>
                      ({row.succeededCount} verified · {row.pendingCount} pending · {row.failedCount} failed)
                    </small>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--sp-ink)', fontVariantNumeric: 'tabular-nums' }}>
                    Collected: {row.currency} {Number(row.collectedAmount).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <div className="sp-grid-2">
        <section className="sp-card-box" aria-labelledby="admin-pending-actions">
          <div className="sp-admin-section-head">
            <div className="sp-admin-section-title-wrap">
              <span className="sp-admin-section-icon" aria-hidden="true">
                <CheckCircle2 size={16} />
              </span>
              <h2 id="admin-pending-actions" className="sp-h3" style={{ margin: 0 }}>
                Pending Actions
              </h2>
            </div>
            {pendingDocsCount > 0 && (
              <span className="sp-status-pill sp-status-pill--more_info_required">
                {pendingDocsCount} document{pendingDocsCount === 1 ? '' : 's'} awaiting review
              </span>
            )}
          </div>

          <div style={{ display: 'grid', gap: '16px' }}>
            <div>
              <div className="sp-admin-subhead">
                Applications Awaiting Review ({pendingApps.length})
              </div>
              {pendingApps.length === 0 ? (
                <div className="sp-admin-empty">No applications awaiting review.</div>
              ) : (
                <div className="sp-admin-list">
                  {pendingApps.slice(0, 5).map((app) => (
                    <div key={app.id} className="sp-admin-list-item">
                      <div className="sp-admin-list-main">
                        <div className="sp-admin-list-title">
                          {app.referenceId} · {app.studentName}
                        </div>
                        <div className="sp-admin-list-meta">
                          {app.courseTitle}
                          {app.universityName ? ` · ${app.universityName}` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                        onClick={() => onNavigateTab('applications', { q: app.referenceId })}
                      >
                        Review
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {isSuperAdmin && (
              <div>
                <div className="sp-admin-subhead">
                  Payments Awaiting Verification ({pendingPayments.length})
                </div>
                {pendingPayments.length === 0 ? (
                  <div className="sp-admin-empty">No pending payments awaiting verification.</div>
                ) : (
                  <div className="sp-admin-list">
                    {pendingPayments.slice(0, 5).map((pay) => (
                      <div key={pay.id} className="sp-admin-list-item">
                        <div className="sp-admin-list-main">
                          <div className="sp-admin-list-title">
                            {pay.transactionRef} · {pay.currency} {Number(pay.amountPaid).toLocaleString()}
                          </div>
                          <div className="sp-admin-list-meta">
                            {pay.studentName} · {pay.courseTitle}
                          </div>
                        </div>
                        <button
                          type="button"
                          className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                          onClick={() => onNavigateTab('payments', { subTab: 'payments' })}
                        >
                          Verify
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {isSuperAdmin && (
          <section className="sp-card-box" aria-labelledby="admin-recent-activity">
            <div className="sp-admin-section-head">
              <div className="sp-admin-section-title-wrap">
                <span className="sp-admin-section-icon" aria-hidden="true">
                  <Activity size={16} />
                </span>
                <h2 id="admin-recent-activity" className="sp-h3" style={{ margin: 0 }}>
                  Recent Administrative &amp; Security Activity
                </h2>
              </div>
              <button
                type="button"
                className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                onClick={() => onNavigateTab('security')}
              >
                Audit Log
              </button>
            </div>
            {recentActivity.length === 0 ? (
              <div className="sp-admin-empty">No audit activity recorded yet.</div>
            ) : (
              <div className="sp-table-wrap" style={{ maxHeight: '380px', overflowY: 'auto' }}>
                <table className="sp-table" style={{ minWidth: '520px' }}>
                  <thead>
                    <tr>
                      <th>Activity</th>
                      <th>University</th>
                      <th>Actor</th>
                      <th>Date</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentActivity.map((ev) => (
                      <tr key={ev.id}>
                        <td>
                          <strong style={{ fontSize: '13px', color: 'var(--sp-ink)' }}>
                            {formatActivityLabel(ev)}
                          </strong>
                        </td>
                        <td style={{ fontSize: '12.5px', color: 'var(--sp-muted)' }}>
                          {ev.universityName || ev.details?.universityName || (ev.targetType === 'university' ? ev.targetId : '—')}
                        </td>
                        <td style={{ fontSize: '12.5px', color: 'var(--sp-muted)' }}>
                          {ev.actorName || ev.actorEmail || 'System'}
                        </td>
                        <td style={{ fontSize: '12px', color: 'var(--sp-muted)', whiteSpace: 'nowrap' }}>
                          {new Date(ev.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                        </td>
                        <td>
                          <AdminStatusBadge
                            status={ev.status === 'failure' ? 'rejected' : ev.status === 'warning' ? 'more_info_required' : 'approved'}
                            label={formatStatusLabel(ev.status)}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
