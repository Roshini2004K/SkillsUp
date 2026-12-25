import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, FileCheck2, ShieldCheck, XCircle } from 'lucide-react';
import {
  fetchAdminUniversitiesApi,
  fetchInstitutionOnboardingApi,
  postInstitutionOnboardingActionApi,
  reviewInstitutionVerificationDocApi,
} from '../../api/backendApi';
import {
  AdminEmptyState,
  AdminFilterToolbar,
  AdminPagination,
  AdminStatusBadge,
} from './AdminShared';

export function AdminVerificationSection({
  isSuperAdmin = false,
  onError,
  onNotice,
  onDataChanged,
  onOpenUniversity,
  initialFilter = {},
}) {
  const [universities, setUniversities] = useState([]);
  const [onboardings, setOnboardings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [q, setQ] = useState(initialFilter.q || '');
  const [classificationFilter, setClassificationFilter] = useState(initialFilter.verificationStatus || 'all');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [expandedUnivId, setExpandedUnivId] = useState('');
  const [busyKey, setBusyKey] = useState('');

  const loadData = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [univRes, onbRes] = await Promise.all([
        fetchAdminUniversitiesApi({}),
        fetchInstitutionOnboardingApi(),
      ]);
      setUniversities(univRes?.universities || []);
      setOnboardings(onbRes?.onboardings || []);
    } catch (err) {
      const msg = err?.message || 'Unable to load university verification data.';
      setLoadError(msg);
      if (onError) onError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const onboardingByUnivId = useMemo(() => {
    const map = {};
    onboardings.forEach((ob) => {
      if (ob.universityId) map[ob.universityId] = ob;
    });
    return map;
  }, [onboardings]);

  const rows = useMemo(() => {
    return universities.map((u) => {
      const ob = onboardingByUnivId[u.id] || null;
      const doneSteps = (ob?.checklist || []).filter((c) => c.done).length;
      const totalSteps = (ob?.checklist || []).length || 11;
      const pct = ob ? Math.round((doneSteps / totalSteps) * 100) : 0;
      const missingCount = Math.max(0, 3 - (u.verifiedDocCount ?? 0));
      return {
        ...u,
        onboarding: ob,
        doneSteps,
        totalSteps,
        onboardingPct: pct,
        missingDocsCount: missingCount,
      };
    });
  }, [universities, onboardingByUnivId]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows.filter((u) => {
      if (classificationFilter !== 'all' && u.verificationStatus !== classificationFilter && u.readinessClassification !== classificationFilter) {
        return false;
      }
      if (!term) return true;
      return (
        String(u.name || '').toLowerCase().includes(term) ||
        String(u.country || '').toLowerCase().includes(term) ||
        String(u.officialEmail || '').toLowerCase().includes(term)
      );
    });
  }, [rows, q, classificationFilter]);

  useEffect(() => {
    setPage(1);
  }, [q, classificationFilter]);

  const paged = useMemo(
    () => filtered.slice((page - 1) * pageSize, page * pageSize),
    [filtered, page]
  );

  const handleDocReview = async (docId, verifiedStatus, fileName) => {
    if (onError) onError('');
    if (onNotice) onNotice('');
    setBusyKey(docId);
    try {
      await reviewInstitutionVerificationDocApi({
        documentId: docId,
        verifiedStatus,
        remarks:
          verifiedStatus === 'verified'
            ? 'Verified by Super Admin.'
            : 'Please upload a clearer or updated copy.',
      });
      if (onNotice) {
        onNotice(`Document "${fileName}" marked as ${verifiedStatus.replace(/_/g, ' ')}.`);
      }
      await loadData();
      if (onDataChanged) await onDataChanged();
    } catch (err) {
      if (onError) onError(err?.message || 'Unable to update document verification status.');
    } finally {
      setBusyKey('');
    }
  };

  const handlePartnershipDecision = async (u, action) => {
    const verb = action === 'approve_partnership' ? 'approve and activate' : 'reject/pause';
    if (!window.confirm(`Are you sure you want to ${verb} the partnership for "${u.name}"?`)) {
      return;
    }
    if (onError) onError('');
    if (onNotice) onNotice('');
    setBusyKey(u.id);
    try {
      await postInstitutionOnboardingActionApi({
        action,
        universityId: u.id,
        remarks:
          action === 'approve_partnership'
            ? 'Partnership approved by Super Admin.'
            : 'Partnership paused/rejected by Super Admin.',
      });
      if (onNotice) {
        onNotice(
          action === 'approve_partnership'
            ? `${u.name} partnership approved and activated.`
            : `${u.name} partnership rejected.`
        );
      }
      await loadData();
      if (onDataChanged) await onDataChanged();
    } catch (err) {
      if (onError) onError(err?.message || 'Unable to update partnership decision.');
    } finally {
      setBusyKey('');
    }
  };

  return (
    <div style={{ display: 'grid', gap: '16px' }}>
      <div className="sp-card-box" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
        <div>
          <h2 className="sp-h3" style={{ margin: 0 }}>University Verification &amp; Partner Readiness</h2>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--sp-muted)' }}>
            Track institutional documents, onboarding completion, and formal verification status. An approved programme offering does not verify a university without verified institutional documents.
          </p>
        </div>
      </div>

      <AdminFilterToolbar
        searchValue={q}
        onSearchChange={setQ}
        searchLabel="Search university verification"
        searchPlaceholder="Search university name, country, or email..."
        hasActiveFilters={Boolean(q || classificationFilter !== 'all')}
        onClearFilters={() => {
          setQ('');
          setClassificationFilter('all');
        }}
        totalCount={rows.length}
        filteredCount={filtered.length}
      >
        <div className="sp-field">
          <label htmlFor="ver-filter-class">Verification Classification</label>
          <select
            id="ver-filter-class"
            value={classificationFilter}
            onChange={(e) => setClassificationFilter(e.target.value)}
          >
            <option value="all">All Classifications</option>
            <option value="not_submitted">Not Submitted</option>
            <option value="pending_review">Pending Review</option>
            <option value="verified">Verified</option>
            <option value="rejected">Rejected</option>
            <option value="under_review">Under Review</option>
            <option value="documents_required">Documents Required</option>
            <option value="pending_verification">Pending Verification</option>
            <option value="sample_demo">Sample / Demo</option>
          </select>
        </div>
      </AdminFilterToolbar>

      {loadError ? (
        <div className="sp-card-box" style={{ color: 'var(--sp-err-ink, #991b1b)' }}>
          {loadError}
        </div>
      ) : loading ? (
        <div className="sp-card-box">Loading verification queue...</div>
      ) : filtered.length === 0 ? (
        <AdminEmptyState
          title="No universities match this verification filter"
          description="Try selecting another classification or clearing the search."
        />
      ) : (
        <div style={{ display: 'grid', gap: '14px' }}>
          <div className="sp-card-box sp-table-wrap" style={{ padding: 0 }}>
            <table className="sp-table">
              <thead>
                <tr>
                  <th>University Name</th>
                  <th>Submitted Docs</th>
                  <th>Approved Docs</th>
                  <th>Missing Docs</th>
                  <th className="sp-admin-hide-mobile">Programme Approval</th>
                  <th className="sp-admin-hide-mobile">Onboarding Completion</th>
                  <th>Verification Classification</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paged.map((u) => {
                  const isExpanded = expandedUnivId === u.id;
                  const docs = u.onboarding?.documents || [];
                  return (
                    <tr key={u.id}>
                      <td>
                        <div style={{ fontWeight: 700 }}>{u.name}</div>
                        <small style={{ color: 'var(--sp-muted)' }}>{u.country || '—'}</small>
                      </td>
                      <td>{u.submittedDocCount ?? 0}</td>
                      <td>{u.verifiedDocCount ?? 0}</td>
                      <td>
                        <span style={{ fontWeight: 700, color: u.missingDocsCount > 0 ? 'var(--sp-err-ink, #991b1b)' : 'var(--sp-ok-ink, #166534)' }}>
                          {u.missingDocsCount}
                        </span>
                      </td>
                      <td className="sp-admin-hide-mobile">
                        <div>{u.approvedOfferingCount ?? 0} approved</div>
                        <small style={{ color: 'var(--sp-muted)' }}>{u.pendingOfferingCount ?? 0} pending review</small>
                      </td>
                      <td className="sp-admin-hide-mobile">
                        {u.onboarding ? (
                          <div>
                            <strong>{u.onboardingPct}%</strong> ({u.doneSteps}/{u.totalSteps})
                          </div>
                        ) : (
                          <span style={{ color: 'var(--sp-muted)' }}>No onboarding record</span>
                        )}
                      </td>
                      <td>
                        <AdminStatusBadge status={u.verificationStatus || u.readinessClassification} />
                      </td>
                      <td>
                        <div className="sp-btn-row" style={{ marginTop: 0 }}>
                          <button
                            type="button"
                            className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                            onClick={() => setExpandedUnivId(isExpanded ? '' : u.id)}
                          >
                            <FileCheck2 size={13} />
                            <span>{isExpanded ? 'Hide Docs' : `Inspect (${docs.length})`}</span>
                          </button>
                          {onOpenUniversity && (
                            <button
                              type="button"
                              className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                              onClick={() => onOpenUniversity(u.id)}
                            >
                              Open University
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <AdminPagination page={page} pageSize={pageSize} totalItems={filtered.length} onPageChange={setPage} />
          </div>

          {expandedUnivId && (() => {
            const target = rows.find((r) => r.id === expandedUnivId);
            if (!target) return null;
            const docs = target.onboarding?.documents || [];
            const checklist = target.onboarding?.checklist || [];
            return (
              <section className="sp-card-box sp-admin-detail-panel" aria-label="Verification inspection">
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
                  <div>
                    <h3 className="sp-h3" style={{ margin: 0 }}>
                      <ShieldCheck size={16} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
                      Verification Inspection — {target.name}
                    </h3>
                    <small style={{ color: 'var(--sp-muted)' }}>
                      Stage: {(target.onboarding?.onboardingStage || 'Not started').replace(/_/g, ' ')} · Partnership: {target.partnershipStatus}
                    </small>
                  </div>
                  <div className="sp-btn-row" style={{ marginTop: 0 }}>
                    {isSuperAdmin && !target.isActive && (
                      <>
                        <button
                          type="button"
                          disabled={busyKey === target.id}
                          className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                          onClick={() => handlePartnershipDecision(target, 'approve_partnership')}
                        >
                          <CheckCircle2 size={14} />
                          <span>Approve Partnership</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyKey === target.id}
                          className="sp-p-btn sp-p-btn--danger sp-p-btn--sm"
                          onClick={() => handlePartnershipDecision(target, 'reject_partnership')}
                        >
                          <XCircle size={14} />
                          <span>Reject Partnership</span>
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                      onClick={() => setExpandedUnivId('')}
                    >
                      Close
                    </button>
                  </div>
                </div>

                <div className="sp-admin-detail-grid">
                  <div className="sp-admin-detail-card">
                    <strong>Submitted Verification Documents ({docs.length})</strong>
                    {docs.length === 0 ? (
                      <span style={{ fontSize: '13px', color: 'var(--sp-muted)' }}>
                        No verification documents submitted yet.
                      </span>
                    ) : (
                      <div style={{ display: 'grid', gap: '8px' }}>
                        {docs.map((doc) => (
                          <div
                            key={doc.id}
                            style={{
                              padding: '10px',
                              borderRadius: '10px',
                              border: '1px solid var(--sp-border)',
                              display: 'grid',
                              gap: '6px',
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                              <div>
                                <div style={{ fontWeight: 700, fontSize: '13px' }}>{doc.docType}</div>
                                <small style={{ color: 'var(--sp-muted)' }}>{doc.fileName} (v{doc.versionNo})</small>
                              </div>
                              <AdminStatusBadge status={doc.verifiedStatus} />
                            </div>
                            {isSuperAdmin && (
                              <div className="sp-btn-row" style={{ marginTop: 0 }}>
                                <button
                                  type="button"
                                  disabled={busyKey === doc.id}
                                  className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                                  onClick={() => handleDocReview(doc.id, 'verified', doc.fileName)}
                                >
                                  Verify Doc
                                </button>
                                <button
                                  type="button"
                                  disabled={busyKey === doc.id}
                                  className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                                  onClick={() => handleDocReview(doc.id, 'reupload_requested', doc.fileName)}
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

                  <div className="sp-admin-detail-card">
                    <strong>Onboarding Checklist ({target.doneSteps}/{target.totalSteps})</strong>
                    {checklist.length === 0 ? (
                      <span style={{ fontSize: '13px', color: 'var(--sp-muted)' }}>
                        No onboarding checklist initialized for this institution.
                      </span>
                    ) : (
                      <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '13px', display: 'grid', gap: '4px' }}>
                        {checklist.map((step) => (
                          <li key={step.key} style={{ color: step.done ? 'var(--sp-ok-ink, #166534)' : 'var(--sp-muted)' }}>
                            {step.done ? '✓ ' : '○ '}
                            {step.label}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </section>
            );
          })()}
        </div>
      )}
    </div>
  );
}
