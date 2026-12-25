import { useMemo, useState } from 'react';
import { updateAdminEntitlementStatusApi } from '../../api/backendApi';
import { AdminSectionHeader } from './AdminShared';

export function AdminEnrolmentsSection({
  isSuperAdmin = false,
  enrollments = [],
  entitlements = [],
  onError,
  onNotice,
  onRefresh,
}) {
  const [univFilter, setUnivFilter] = useState('all');
  const [progFilter, setProgFilter] = useState('all');
  const [q, setQ] = useState('');
  const [selectedEnr, setSelectedEnr] = useState(null);
  const [reasonByEnt, setReasonByEnt] = useState({});
  const [busyEntId, setBusyEntId] = useState('');

  const entitlementByEnrId = useMemo(() => {
    const map = {};
    entitlements.forEach((ent) => {
      if (ent.enrollmentId) map[ent.enrollmentId] = ent;
    });
    return map;
  }, [entitlements]);

  const universityOptions = useMemo(
    () => Array.from(new Set(enrollments.map((e) => e.universityName).filter(Boolean))).sort(),
    [enrollments]
  );
  const programmeOptions = useMemo(
    () => Array.from(new Set(enrollments.map((e) => e.courseTitle).filter(Boolean))).sort(),
    [enrollments]
  );

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return enrollments.filter((enr) => {
      if (univFilter !== 'all' && enr.universityName !== univFilter) return false;
      if (progFilter !== 'all' && enr.courseTitle !== progFilter) return false;
      if (!term) return true;
      return (
        String(enr.enrollmentNumber || '').toLowerCase().includes(term) ||
        String(enr.studentName || '').toLowerCase().includes(term) ||
        String(enr.studentEmail || '').toLowerCase().includes(term) ||
        String(enr.applicationRef || '').toLowerCase().includes(term)
      );
    });
  }, [enrollments, univFilter, progFilter, q]);

  const handleEntitlementStatus = async (ent, nextStatus) => {
    if (!ent?.id) return;
    const reason = (reasonByEnt[ent.id] || '').trim();
    if (['suspended', 'revoked'].includes(nextStatus) && reason.length < 3) {
      if (onError) onError('Please enter a reason before suspending or revoking course access.');
      return;
    }
    if (onError) onError('');
    if (onNotice) onNotice('');
    setBusyEntId(ent.id);
    try {
      await updateAdminEntitlementStatusApi(ent.id, nextStatus, reason);
      if (onNotice) onNotice(`Entitlement ${ent.id} updated to ${nextStatus}.`);
      setReasonByEnt((prev) => ({ ...prev, [ent.id]: '' }));
      if (onRefresh) await onRefresh();
    } catch (err) {
      if (onError) onError(err?.message || 'Unable to update course entitlement.');
    } finally {
      setBusyEntId('');
    }
  };

  return (
    <div style={{ display: 'grid', gap: '16px' }}>
      <AdminSectionHeader
        title="Confirmed Enrolments"
        subtitle="Track confirmed candidate enrolments, course access entitlements, and institution-level enrolment status."
      />
      <div className="sp-card-box sp-grid-3" style={{ gap: '10px' }}>
        <div className="sp-field">
          <label htmlFor="enr-filter-univ">Institution</label>
          <select id="enr-filter-univ" value={univFilter} onChange={(e) => setUnivFilter(e.target.value)}>
            <option value="all">All Institutions</option>
            {universityOptions.map((u) => (
              <option key={u} value={u}>{u}</option>
            ))}
          </select>
        </div>
        <div className="sp-field">
          <label htmlFor="enr-filter-prog">Programme</label>
          <select id="enr-filter-prog" value={progFilter} onChange={(e) => setProgFilter(e.target.value)}>
            <option value="all">All Programmes</option>
            {programmeOptions.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
        <div className="sp-field">
          <label htmlFor="enr-search">Search Enrolments</label>
          <input
            id="enr-search"
            type="search"
            placeholder="Enrolment #, student name, email..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      </div>

      <div className="sp-card-box sp-table-wrap">
        {filtered.length === 0 ? (
          <p style={{ margin: 0 }}>
            No confirmed enrolments match this filter. Enrolments are created atomically only after payment verification succeeds.
          </p>
        ) : (
          <table className="sp-table">
            <thead>
              <tr>
                <th>Enrolment #</th>
                <th>Student</th>
                <th>{isSuperAdmin ? 'Application & Verified Payment' : 'Application'}</th>
                <th>University → Programme Offering</th>
                <th>Entitlement &amp; Access</th>
                <th>Enrolment Date</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((enr) => {
                const ent = entitlementByEnrId[enr.id] || null;
                const entStatus = ent?.entitlementStatus || enr.entitlementStatus || (enr.unlocked ? 'active' : 'locked');
                return (
                  <tr key={enr.id}>
                    <td style={{ fontWeight: 700 }}>{enr.enrollmentNumber}</td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{enr.studentName || enr.studentId}</div>
                      <small style={{ color: 'var(--sp-muted)' }}>{enr.studentEmail}</small>
                    </td>
                    <td>
                      <div>App: {enr.applicationRef || enr.applicationId}</div>
                      {isSuperAdmin && (
                        <small style={{ color: 'var(--sp-muted)' }}>
                          Paid: {enr.transactionRef || enr.paymentId}
                          {enr.amountPaid != null ? ` (${enr.currency} ${Number(enr.amountPaid).toLocaleString()})` : ''}
                        </small>
                      )}
                    </td>
                    <td>
                      <div>{enr.courseTitle}</div>
                      <small style={{ color: 'var(--sp-muted)' }}>
                        {enr.universityName || '—'}
                        {enr.intakeLabel ? ` · ${enr.intakeLabel}` : ''}
                        {enr.offeringCode ? ` (${enr.offeringCode})` : ''}
                      </small>
                    </td>
                    <td>
                      <span
                        className={`sp-status-pill sp-status-pill--${
                          entStatus === 'active' ? 'enrolled' : entStatus === 'completed' ? 'approved' : 'rejected'
                        }`}
                      >
                        {entStatus}
                      </span>
                      <div>
                        <small style={{ color: 'var(--sp-muted)' }}>
                          Campus: {enr.unlocked ? 'Unlocked' : 'Locked'}
                        </small>
                      </div>
                    </td>
                    <td>{new Date(enr.enrolledAt).toLocaleDateString()}</td>
                    <td>
                      <button
                        type="button"
                        className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                        onClick={() => setSelectedEnr(selectedEnr?.id === enr.id ? null : enr)}
                      >
                        {selectedEnr?.id === enr.id ? 'Hide' : 'Inspect'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {selectedEnr && (
        <section className="sp-card-box" aria-live="polite" style={{ display: 'grid', gap: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <h3 className="sp-h3" style={{ margin: 0 }}>
              Enrolment {selectedEnr.enrollmentNumber} — {selectedEnr.studentName}
            </h3>
            <button
              type="button"
              className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
              onClick={() => setSelectedEnr(null)}
            >
              Close
            </button>
          </div>
          <div className="sp-grid-2" style={{ fontSize: '13.5px' }}>
            <div><strong>Candidate:</strong> {selectedEnr.studentName} ({selectedEnr.studentEmail})</div>
            <div><strong>Institution:</strong> {selectedEnr.universityName || '—'}</div>
            <div><strong>Programme:</strong> {selectedEnr.courseTitle} ({selectedEnr.offeringCode || '—'})</div>
            <div><strong>Intake:</strong> {selectedEnr.intakeLabel || '—'}</div>
            <div><strong>Application Ref:</strong> {selectedEnr.applicationRef || selectedEnr.applicationId}</div>
            <div><strong>Smart Campus Unlocked:</strong> {selectedEnr.unlocked ? 'Yes' : 'No'}</div>
          </div>

          {isSuperAdmin && entitlementByEnrId[selectedEnr.id] && (() => {
            const ent = entitlementByEnrId[selectedEnr.id];
            return (
              <div style={{ borderTop: '1px solid var(--sp-border)', paddingTop: '12px', display: 'grid', gap: '10px' }}>
                <div>
                  <strong>Course Access Entitlement ({ent.id}):</strong>{' '}
                  <span className={`sp-status-pill sp-status-pill--${ent.entitlementStatus === 'active' ? 'approved' : 'rejected'}`}>
                    {ent.entitlementStatus}
                  </span>
                  {ent.revocationReason ? ` · Reason: ${ent.revocationReason}` : ''}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                  <input
                    type="text"
                    placeholder="Reason (required to suspend or revoke)..."
                    value={reasonByEnt[ent.id] || ''}
                    onChange={(e) => setReasonByEnt((p) => ({ ...p, [ent.id]: e.target.value }))}
                    style={{ flex: '1 1 240px', padding: '7px 10px', borderRadius: '8px', border: '1px solid var(--sp-border)', fontSize: '13px' }}
                  />
                  {ent.entitlementStatus !== 'active' && (
                    <button
                      type="button"
                      disabled={busyEntId === ent.id}
                      className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                      onClick={() => handleEntitlementStatus(ent, 'active')}
                    >
                      Activate Access
                    </button>
                  )}
                  {ent.entitlementStatus === 'active' && (
                    <button
                      type="button"
                      disabled={busyEntId === ent.id}
                      className="sp-p-btn sp-p-btn--danger sp-p-btn--sm"
                      onClick={() => handleEntitlementStatus(ent, 'suspended')}
                    >
                      Suspend Access
                    </button>
                  )}
                  {ent.entitlementStatus !== 'revoked' && (
                    <button
                      type="button"
                      disabled={busyEntId === ent.id}
                      className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                      onClick={() => handleEntitlementStatus(ent, 'revoked')}
                    >
                      Revoke Access
                    </button>
                  )}
                </div>
              </div>
            );
          })()}
        </section>
      )}
    </div>
  );
}
