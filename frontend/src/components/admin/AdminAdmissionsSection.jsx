import { useEffect, useMemo, useState } from 'react';
import { Eye } from 'lucide-react';
import { adminActionApi } from '../../api/backendApi';
import {
  AdminEmptyState,
  AdminFilterToolbar,
  AdminPagination,
  AdminStatusBadge,
  formatStatusLabel,
} from './AdminShared';

export function AdminAdmissionsSection({
  isSuperAdmin = false,
  applications = [],
  onError,
  onNotice,
  onRefresh,
  initialFilter = {},
}) {
  const [statusFilter, setStatusFilter] = useState(initialFilter.status || 'all');
  const [univFilter, setUnivFilter] = useState(initialFilter.universityName || 'all');
  const [progFilter, setProgFilter] = useState(initialFilter.courseTitle || 'all');
  const [fieldFilter, setFieldFilter] = useState(initialFilter.courseField || 'all');
  const [levelFilter, setLevelFilter] = useState(initialFilter.courseLevel || 'all');
  const [paymentFilter, setPaymentFilter] = useState(initialFilter.paymentStatus || 'all');
  const [enrolmentFilter, setEnrolmentFilter] = useState(initialFilter.enrolmentStatus || 'all');
  const [dateFrom, setDateFrom] = useState(initialFilter.dateFrom || '');
  const [dateTo, setDateTo] = useState(initialFilter.dateTo || '');
  const [sortBy, setSortBy] = useState('date_desc');
  const [q, setQ] = useState(initialFilter.q || '');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [selectedId, setSelectedId] = useState('');
  const [notesByApp, setNotesByApp] = useState({});
  const [busyId, setBusyId] = useState('');

  useEffect(() => {
    if (initialFilter.status) setStatusFilter(initialFilter.status);
    if (initialFilter.q !== undefined) setQ(initialFilter.q);
  }, [initialFilter.status, initialFilter.q]);

  const institutionOptions = useMemo(
    () => Array.from(new Set(applications.map((a) => a.universityName).filter(Boolean))).sort(),
    [applications]
  );
  const programmeOptions = useMemo(
    () => Array.from(new Set(applications.map((a) => a.courseTitle).filter(Boolean))).sort(),
    [applications]
  );
  const fieldOptions = useMemo(
    () => Array.from(new Set(applications.map((a) => a.courseField).filter(Boolean))).sort(),
    [applications]
  );
  const levelOptions = useMemo(
    () => Array.from(new Set(applications.map((a) => a.courseLevel || a.academic?.highestQualification).filter(Boolean))).sort(),
    [applications]
  );

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = applications.filter((app) => {
      if (statusFilter === 'recommended') {
        if (!app.institutionRecommendation || app.institutionRecommendation === 'none') return false;
      } else if (statusFilter === 'approved') {
        if (!['approved', 'payment_pending'].includes(app.status)) return false;
      } else if (statusFilter !== 'all' && app.status !== statusFilter) {
        return false;
      }

      if (univFilter !== 'all' && app.universityName !== univFilter) return false;
      if (progFilter !== 'all' && app.courseTitle !== progFilter) return false;
      if (fieldFilter !== 'all' && app.courseField !== fieldFilter) return false;

      const appLevel = app.courseLevel || app.academic?.highestQualification || '';
      if (levelFilter !== 'all' && appLevel !== levelFilter) return false;

      if (isSuperAdmin && paymentFilter !== 'all' && (app.paymentStatus || 'not_initiated') !== paymentFilter) {
        return false;
      }
      if (enrolmentFilter !== 'all' && (app.enrolmentStatus || 'not_enrolled') !== enrolmentFilter) {
        return false;
      }

      if (dateFrom || dateTo) {
        const subDate = (app.submittedAt || app.createdAt || '').slice(0, 10);
        if (dateFrom && subDate < dateFrom) return false;
        if (dateTo && subDate > dateTo) return false;
      }

      if (!term) return true;
      return (
        String(app.referenceId || '').toLowerCase().includes(term) ||
        String(app.studentName || '').toLowerCase().includes(term) ||
        String(app.studentEmail || '').toLowerCase().includes(term) ||
        String(app.courseTitle || '').toLowerCase().includes(term) ||
        String(app.universityName || '').toLowerCase().includes(term)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'name_asc') return String(a.studentName || '').localeCompare(String(b.studentName || ''));
      if (sortBy === 'date_asc') return new Date(a.submittedAt || 0) - new Date(b.submittedAt || 0);
      return new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0);
    });
  }, [
    applications,
    statusFilter,
    univFilter,
    progFilter,
    fieldFilter,
    levelFilter,
    paymentFilter,
    enrolmentFilter,
    dateFrom,
    dateTo,
    sortBy,
    q,
    isSuperAdmin,
  ]);

  useEffect(() => {
    setPage(1);
  }, [statusFilter, univFilter, progFilter, fieldFilter, levelFilter, paymentFilter, enrolmentFilter, dateFrom, dateTo, q, sortBy]);

  const paged = useMemo(
    () => filtered.slice((page - 1) * pageSize, page * pageSize),
    [filtered, page]
  );

  const selectedApp = useMemo(
    () => applications.find((a) => a.id === selectedId) || null,
    [applications, selectedId]
  );

  const handleReview = async (app, targetStatus) => {
    if (['rejected', 'withdrawn'].includes(targetStatus)) {
      if (!window.confirm(`Are you sure you want to mark application ${app.referenceId} as ${targetStatus}?`)) {
        return;
      }
    }
    onError('');
    onNotice('');
    setBusyId(app.id);
    try {
      const customNote = (notesByApp[app.id] || '').trim();
      await adminActionApi({
        action: 'review_application',
        applicationId: app.id,
        status: targetStatus,
        reviewNote: customNote,
      });
      setNotesByApp((p) => ({ ...p, [app.id]: '' }));
      onNotice(`Application ${app.referenceId} updated to ${formatStatusLabel(targetStatus)}.`);
      await onRefresh();
    } catch (err) {
      onError(err?.message || 'Failed to update application status.');
    } finally {
      setBusyId('');
    }
  };

  const handleVerifyDoc = async (docId, verifiedStatus) => {
    onError('');
    onNotice('');
    try {
      await adminActionApi({
        action: 'verify_document',
        docId,
        verifiedStatus,
      });
      onNotice(`Document status updated to ${formatStatusLabel(verifiedStatus)}.`);
      await onRefresh();
    } catch (err) {
      onError(err?.message || 'Failed to update document status.');
    }
  };

  const clearFilters = () => {
    setQ('');
    setStatusFilter('all');
    setUnivFilter('all');
    setProgFilter('all');
    setFieldFilter('all');
    setLevelFilter('all');
    setPaymentFilter('all');
    setEnrolmentFilter('all');
    setDateFrom('');
    setDateTo('');
    setSortBy('date_desc');
  };

  const hasActiveFilters = Boolean(
    q ||
      statusFilter !== 'all' ||
      univFilter !== 'all' ||
      progFilter !== 'all' ||
      fieldFilter !== 'all' ||
      levelFilter !== 'all' ||
      paymentFilter !== 'all' ||
      enrolmentFilter !== 'all' ||
      dateFrom ||
      dateTo ||
      sortBy !== 'date_desc'
  );

  return (
    <div style={{ display: 'grid', gap: '16px' }}>
      <AdminFilterToolbar
        searchValue={q}
        onSearchChange={setQ}
        searchLabel="Search candidate applications"
        searchPlaceholder="Search candidate name, email, application ID, or programme..."
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
        totalCount={applications.length}
        filteredCount={filtered.length}
      >
        <div className="sp-field">
          <label htmlFor="adm-filter-univ">University</label>
          <select id="adm-filter-univ" value={univFilter} onChange={(e) => setUnivFilter(e.target.value)}>
            <option value="all">All Universities</option>
            {institutionOptions.map((u) => (
              <option key={u} value={u}>{u}</option>
            ))}
          </select>
        </div>
        <div className="sp-field">
          <label htmlFor="adm-filter-prog">Programme</label>
          <select id="adm-filter-prog" value={progFilter} onChange={(e) => setProgFilter(e.target.value)}>
            <option value="all">All Programmes</option>
            {programmeOptions.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
        <div className="sp-field">
          <label htmlFor="adm-filter-field">Field of Study</label>
          <select id="adm-filter-field" value={fieldFilter} onChange={(e) => setFieldFilter(e.target.value)}>
            <option value="all">All Fields</option>
            {fieldOptions.map((f) => (
              <option key={f} value={f}>{f}</option>
            ))}
          </select>
        </div>
        <div className="sp-field">
          <label htmlFor="adm-filter-level">Qualification Level</label>
          <select id="adm-filter-level" value={levelFilter} onChange={(e) => setLevelFilter(e.target.value)}>
            <option value="all">All Levels</option>
            {levelOptions.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
        </div>
        <div className="sp-field">
          <label htmlFor="adm-filter-status">Application Status</label>
          <select id="adm-filter-status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All Statuses</option>
            <option value="submitted">Submitted</option>
            <option value="under_review">Under Review</option>
            <option value="more_info_required">Additional Info Required</option>
            <option value="recommended">Recommended</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="withdrawn">Withdrawn</option>
            <option value="enrolled">Enrolled</option>
          </select>
        </div>
        {isSuperAdmin && (
          <div className="sp-field">
            <label htmlFor="adm-filter-payment">Payment Status</label>
            <select id="adm-filter-payment" value={paymentFilter} onChange={(e) => setPaymentFilter(e.target.value)}>
              <option value="all">All Payment Statuses</option>
              <option value="not_initiated">Not Initiated</option>
              <option value="pending">Pending Verification</option>
              <option value="succeeded">Paid &amp; Verified</option>
              <option value="failed">Failed</option>
              <option value="refunded">Refunded</option>
            </select>
          </div>
        )}
        <div className="sp-field">
          <label htmlFor="adm-filter-enrolment">Enrolment Status</label>
          <select id="adm-filter-enrolment" value={enrolmentFilter} onChange={(e) => setEnrolmentFilter(e.target.value)}>
            <option value="all">All Enrolment Statuses</option>
            <option value="not_enrolled">Not Enrolled</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="revoked">Revoked</option>
          </select>
        </div>
        <div className="sp-field">
          <label htmlFor="adm-filter-from">Applied From</label>
          <input id="adm-filter-from" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
        </div>
        <div className="sp-field">
          <label htmlFor="adm-filter-to">Applied To</label>
          <input id="adm-filter-to" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
        </div>
        <div className="sp-field">
          <label htmlFor="adm-filter-sort">Sort By</label>
          <select id="adm-filter-sort" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="date_desc">Newest Applications</option>
            <option value="date_asc">Oldest Applications</option>
            <option value="name_asc">Candidate Name (A → Z)</option>
          </select>
        </div>
      </AdminFilterToolbar>

      {filtered.length === 0 ? (
        <AdminEmptyState
          title="No candidate applications match your filters"
          description="Try clearing your search or adjusting the status, university, or date filters."
        />
      ) : (
        <div className="sp-card-box sp-table-wrap" style={{ padding: 0 }}>
          <table className="sp-table">
            <thead>
              <tr>
                <th>Candidate Name</th>
                <th className="sp-admin-hide-mobile">Candidate Email</th>
                <th>Application ID</th>
                <th className="sp-admin-hide-mobile">University</th>
                <th>Applied Programme</th>
                <th className="sp-admin-hide-mobile">Qualification Level</th>
                <th className="sp-admin-hide-mobile">Application Date</th>
                <th>Application Status</th>
                {isSuperAdmin && <th className="sp-admin-hide-mobile">Payment Status</th>}
                <th className="sp-admin-hide-mobile">Enrolment Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paged.map((app) => {
                const qualLevel = app.courseLevel || app.academic?.highestQualification || '—';
                const displayAppStatus =
                  app.institutionRecommendation === 'recommended' && ['submitted', 'under_review'].includes(app.status)
                    ? 'recommended'
                    : app.status;
                return (
                  <tr key={app.id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{app.studentName}</div>
                      <small style={{ color: 'var(--sp-muted)' }}>{app.intakeLabel || '—'}</small>
                    </td>
                    <td className="sp-admin-hide-mobile">{app.studentEmail}</td>
                    <td>
                      <code style={{ fontSize: '12px', fontWeight: 700 }}>{app.referenceId}</code>
                    </td>
                    <td className="sp-admin-hide-mobile">{app.universityName || '—'}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{app.courseTitle}</div>
                      {app.courseField && (
                        <small style={{ color: 'var(--sp-muted)' }}>{app.courseField}</small>
                      )}
                    </td>
                    <td className="sp-admin-hide-mobile">{qualLevel}</td>
                    <td className="sp-admin-hide-mobile">
                      {app.submittedAt ? new Date(app.submittedAt).toLocaleDateString() : '—'}
                    </td>
                    <td>
                      <AdminStatusBadge status={displayAppStatus} />
                    </td>
                    {isSuperAdmin && (
                      <td className="sp-admin-hide-mobile">
                        <AdminStatusBadge status={app.paymentStatus || 'not_initiated'} />
                      </td>
                    )}
                    <td className="sp-admin-hide-mobile">
                      <AdminStatusBadge status={app.enrolmentStatus || 'not_enrolled'} />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                        onClick={() => setSelectedId(selectedId === app.id ? '' : app.id)}
                      >
                        <Eye size={13} />
                        <span>{selectedId === app.id ? 'Hide' : 'View'}</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <AdminPagination page={page} pageSize={pageSize} totalItems={filtered.length} onPageChange={setPage} />
        </div>
      )}

      {selectedApp && (
        <section className="sp-card-box sp-admin-detail-panel" aria-label="Application detail view">
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--sp-muted)' }}>
                {selectedApp.referenceId} · Applied {new Date(selectedApp.submittedAt).toLocaleString()}
              </div>
              <h3 className="sp-h3" style={{ margin: '4px 0 2px' }}>
                {selectedApp.studentName} — {selectedApp.courseTitle}
              </h3>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '6px' }}>
                <AdminStatusBadge status={selectedApp.status} />
                {isSuperAdmin && (
                  <AdminStatusBadge
                    status={selectedApp.paymentStatus || 'not_initiated'}
                    label={`Payment: ${formatStatusLabel(selectedApp.paymentStatus || 'not_initiated')}`}
                  />
                )}
                <AdminStatusBadge
                  status={selectedApp.enrolmentStatus || 'not_enrolled'}
                  label={`Enrolment: ${formatStatusLabel(selectedApp.enrolmentStatus || 'not_enrolled')}`}
                />
              </div>
            </div>
            <button
              type="button"
              className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
              onClick={() => setSelectedId('')}
            >
              Close Details
            </button>
          </div>

          <div className="sp-admin-detail-grid">
            <div className="sp-admin-detail-card">
              <strong>Candidate Information</strong>
              <span style={{ fontSize: '13px' }}>Name: {selectedApp.personal?.fullName || selectedApp.studentName}</span>
              <span style={{ fontSize: '13px' }}>Email: {selectedApp.studentEmail}</span>
              <span style={{ fontSize: '13px' }}>Phone: {selectedApp.contact?.phone || '—'}</span>
              <span style={{ fontSize: '13px' }}>
                Location: {selectedApp.contact?.city || '—'}, {selectedApp.contact?.countryCode || '—'}
              </span>
              <span style={{ fontSize: '13px' }}>
                Prior Qualification: {selectedApp.academic?.highestQualification || '—'} ({selectedApp.academic?.institution || '—'})
              </span>
              <span style={{ fontSize: '13px' }}>
                Score / Grad Year: {selectedApp.academic?.score || '—'} · {selectedApp.academic?.graduationYear || '—'}
              </span>
            </div>

            <div className="sp-admin-detail-card">
              <strong>Selected Programme &amp; University</strong>
              <span style={{ fontSize: '13px' }}>University: {selectedApp.universityName || '—'}</span>
              <span style={{ fontSize: '13px' }}>Programme: {selectedApp.courseTitle}</span>
              <span style={{ fontSize: '13px' }}>Field of Study: {selectedApp.courseField || '—'}</span>
              <span style={{ fontSize: '13px' }}>Qualification Level: {selectedApp.courseLevel || '—'}</span>
              <span style={{ fontSize: '13px' }}>
                Intake: {selectedApp.intakeLabel || '—'} {selectedApp.offeringCode ? `(${selectedApp.offeringCode})` : ''}
              </span>
              {selectedApp.institutionRecommendation && selectedApp.institutionRecommendation !== 'none' && (
                <span style={{ fontSize: '13px' }}>
                  Institution Recommendation: <strong>{formatStatusLabel(selectedApp.institutionRecommendation)}</strong>
                  {selectedApp.institutionRecommendationNote ? ` — ${selectedApp.institutionRecommendationNote}` : ''}
                </span>
              )}
            </div>

            <div className="sp-admin-detail-card">
              <strong>Submitted Documents ({selectedApp.documents?.length || 0})</strong>
              {(selectedApp.documents || []).length === 0 ? (
                <span style={{ fontSize: '13px', color: 'var(--sp-muted)' }}>No documents attached.</span>
              ) : (
                <div style={{ display: 'grid', gap: '8px' }}>
                  {selectedApp.documents.map((doc) => (
                    <div
                      key={doc.id}
                      style={{
                        padding: '8px 10px',
                        border: '1px solid var(--sp-border)',
                        borderRadius: '10px',
                        display: 'grid',
                        gap: '6px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '13px', fontWeight: 600 }}>{doc.type}: {doc.fileName}</span>
                        <AdminStatusBadge status={doc.verifiedStatus} />
                      </div>
                      {isSuperAdmin && (
                        <div className="sp-btn-row" style={{ marginTop: 0 }}>
                          <button
                            type="button"
                            className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                            onClick={() => handleVerifyDoc(doc.id, 'verified')}
                          >
                            Verify
                          </button>
                          <button
                            type="button"
                            className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                            onClick={() => handleVerifyDoc(doc.id, 'reupload_requested')}
                          >
                            Request Re-upload
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {isSuperAdmin && ['submitted', 'under_review', 'more_info_required', 'approved', 'payment_pending'].includes(selectedApp.status) && (
            <div className="sp-admin-detail-card">
              <strong>Administrative Review Actions</strong>
              <input
                type="text"
                aria-label={`Review note for ${selectedApp.referenceId}`}
                placeholder="Optional review note (sent to applicant & logged in review history)..."
                value={notesByApp[selectedApp.id] || ''}
                onChange={(e) => setNotesByApp((p) => ({ ...p, [selectedApp.id]: e.target.value }))}
                style={{ width: '100%', padding: '8px 12px', borderRadius: '10px', border: '1.5px solid var(--sp-border)', fontSize: '13px' }}
              />
              <div className="sp-btn-row" style={{ marginTop: 0 }}>
                {['submitted', 'more_info_required'].includes(selectedApp.status) && (
                  <button
                    type="button"
                    disabled={busyId === selectedApp.id}
                    className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                    onClick={() => handleReview(selectedApp, 'under_review')}
                  >
                    Mark Under Review
                  </button>
                )}
                {['submitted', 'under_review', 'more_info_required'].includes(selectedApp.status) && (
                  <>
                    <button
                      type="button"
                      disabled={busyId === selectedApp.id}
                      className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                      onClick={() => handleReview(selectedApp, 'approved')}
                    >
                      Approve Application
                    </button>
                    <button
                      type="button"
                      disabled={busyId === selectedApp.id}
                      className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                      onClick={() => handleReview(selectedApp, 'more_info_required')}
                    >
                      Request Additional Info
                    </button>
                  </>
                )}
                <button
                  type="button"
                  disabled={busyId === selectedApp.id}
                  className="sp-p-btn sp-p-btn--danger sp-p-btn--sm"
                  onClick={() => handleReview(selectedApp, 'rejected')}
                >
                  Reject
                </button>
                <button
                  type="button"
                  disabled={busyId === selectedApp.id}
                  className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                  onClick={() => handleReview(selectedApp, 'withdrawn')}
                >
                  Mark Withdrawn
                </button>
              </div>
            </div>
          )}

          <div className="sp-admin-detail-card">
            <strong>Application History ({selectedApp.reviewHistory?.length || 0})</strong>
            {(selectedApp.reviewHistory || []).length === 0 ? (
              <span style={{ fontSize: '13px', color: 'var(--sp-muted)' }}>No review entries recorded yet.</span>
            ) : (
              <div style={{ display: 'grid', gap: '6px' }}>
                {selectedApp.reviewHistory.map((rev, idx) => (
                  <div key={idx} style={{ padding: '8px 10px', border: '1px solid var(--sp-border)', borderRadius: '10px', fontSize: '13px' }}>
                    <strong>{rev.label}</strong> · {rev.actor} · {new Date(rev.timestamp).toLocaleString()}
                    <div style={{ color: 'var(--sp-muted)', marginTop: '2px' }}>{rev.note}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
