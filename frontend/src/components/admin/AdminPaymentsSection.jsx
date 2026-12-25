import { useMemo, useState } from 'react';
import { adminActionApi, fetchAdminPaymentDetailApi, refundAdminPaymentApi } from '../../api/backendApi';
import { openPrintableReceiptWindow } from './AdminReceiptsSection';
import { AdminSectionHeader } from './AdminShared';

export function AdminPaymentsSection({
  payments = [],
  unpaidApprovedApplications = [],
  onError,
  onNotice,
  onRefresh,
}) {
  const [filter, setFilter] = useState('all'); // 'all' | 'no_payment_initiated' | 'pending' | 'succeeded' | 'failed'
  const [notesByPay, setNotesByPay] = useState({});
  const [busyId, setBusyId] = useState('');
  const [historyByPay, setHistoryByPay] = useState({});
  const [expandedPayId, setExpandedPayId] = useState('');

  const handleToggleHistory = async (pay) => {
    if (expandedPayId === pay.id) {
      setExpandedPayId('');
      return;
    }
    setExpandedPayId(pay.id);
    if (!historyByPay[pay.id]) {
      try {
        const res = await fetchAdminPaymentDetailApi(pay.id);
        setHistoryByPay((prev) => ({
          ...prev,
          [pay.id]: res?.verificationHistory || [],
        }));
      } catch (err) {
        onError(err?.message || 'Unable to load payment verification history.');
      }
    }
  };

  const rows = useMemo(() => {
    if (filter === 'no_payment_initiated') return [];
    if (filter === 'all') return payments;
    return payments.filter((p) => p.status === filter);
  }, [payments, filter]);

  const showUnpaid = filter === 'all' || filter === 'no_payment_initiated';

  const counts = {
    all: payments.length + unpaidApprovedApplications.length,
    no_payment_initiated: unpaidApprovedApplications.length,
    pending: payments.filter((p) => p.status === 'pending').length,
    succeeded: payments.filter((p) => p.status === 'succeeded').length,
    failed: payments.filter((p) => p.status === 'failed').length,
    refunded: payments.filter((p) => p.status === 'refunded').length,
  };

  const handleDecision = async (pay, action) => {
    onError('');
    onNotice('');
    setBusyId(pay.id);
    try {
      const note = (notesByPay[pay.id] || '').trim();
      const verificationNote =
        note ||
        (action === 'verify_payment'
          ? 'Verified and confirmed via Admissions Admin Console.'
          : action === 'refund_payment'
            ? 'Demo payment refunded via Super Admin Console.'
            : 'Marked as failed via Admissions Admin Console.');
      const res =
        action === 'refund_payment'
          ? await refundAdminPaymentApi({ paymentId: pay.id, note: verificationNote })
          : await adminActionApi({
              action,
              paymentId: pay.id,
              verificationNote,
            });
      if (action === 'verify_payment') {
        onNotice(`Payment verified. Enrolment ${res?.enrollment?.enrollmentNumber || ''} confirmed.`);
      } else if (action === 'refund_payment') {
        onNotice(`Payment ${pay.transactionRef} marked as refunded and access revoked.`);
      } else {
        onNotice('Pending payment marked as failed.');
      }
      setNotesByPay((p) => ({ ...p, [pay.id]: '' }));
      await onRefresh();
    } catch (err) {
      onError(err?.message || 'Failed to update payment verification.');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div style={{ display: 'grid', gap: '16px' }}>
      <div className="sp-card-box">
        <div className="sp-tabs" style={{ marginBottom: 0 }}>
          {[
            ['all', `All (${counts.all})`],
            ['no_payment_initiated', `No Payment Initiated (${counts.no_payment_initiated})`],
            ['pending', `Payment Pending (${counts.pending})`],
            ['succeeded', `Verified & Succeeded (${counts.succeeded})`],
            ['failed', `Failed / Rejected (${counts.failed})`],
            ['refunded', `Refunded (${counts.refunded})`],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`sp-tab-btn${filter === key ? ' is-active' : ''}`}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filter !== 'no_payment_initiated' && (
        <div className="sp-card-box sp-table-wrap">
          {rows.length === 0 ? (
            <p style={{ margin: 0 }}>No payments match this status.</p>
          ) : (
            <table className="sp-table">
              <thead>
                <tr>
                  <th>Transaction Ref</th>
                  <th>Applicant &amp; Application</th>
                  <th>University &amp; Programme</th>
                  <th>Authoritative Amount</th>
                  <th>Status &amp; Audit</th>
                  <th>Verification Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((pay) => (
                  <tr key={pay.id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{pay.transactionRef}</div>
                      <small style={{ color: 'var(--sp-muted)' }}>{pay.method}</small>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{pay.studentName || pay.studentId}</div>
                      <small style={{ color: 'var(--sp-muted)' }}>
                        {pay.studentEmail}
                        {pay.applicationRef ? ` · ${pay.applicationRef}` : ''}
                      </small>
                    </td>
                    <td>
                      <div>{pay.courseTitle}</div>
                      <small style={{ color: 'var(--sp-muted)' }}>
                        {pay.universityName || '—'}
                        {pay.intakeLabel ? ` · ${pay.intakeLabel}` : ''}
                      </small>
                    </td>
                    <td style={{ fontWeight: 700 }}>
                      {pay.currency} {Number(pay.amountPaid).toLocaleString()}
                    </td>
                    <td>
                      <span className={`sp-status-pill sp-status-pill--${pay.status}`}>{pay.status}</span>
                      {(pay.verifiedByName || pay.verificationNote) && (
                        <div style={{ fontSize: '11.5px', color: 'var(--sp-muted)', marginTop: '4px' }}>
                          {pay.verifiedByName ? `By ${pay.verifiedByName}` : ''}{' '}
                          {pay.verifiedAt ? `(${new Date(pay.verifiedAt).toLocaleDateString()})` : ''}
                          {pay.verificationNote ? ` — ${pay.verificationNote}` : ''}
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'grid', gap: '6px' }}>
                        {pay.status === 'pending' ? (
                          <>
                            <input
                              type="text"
                              aria-label={`Verification note for ${pay.transactionRef}`}
                              placeholder="Verification note..."
                              value={notesByPay[pay.id] || ''}
                              onChange={(e) => setNotesByPay((p) => ({ ...p, [pay.id]: e.target.value }))}
                              style={{ padding: '6px 8px', borderRadius: '8px', border: '1px solid var(--sp-border)', fontSize: '12px' }}
                            />
                            <div className="sp-btn-row" style={{ marginTop: 0 }}>
                              <button
                                type="button"
                                disabled={busyId === pay.id}
                                className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                                onClick={() => handleDecision(pay, 'verify_payment')}
                              >
                                Verify &amp; Enrol
                              </button>
                              <button
                                type="button"
                                disabled={busyId === pay.id}
                                className="sp-p-btn sp-p-btn--danger sp-p-btn--sm"
                                onClick={() => handleDecision(pay, 'reject_payment')}
                              >
                                Reject
                              </button>
                            </div>
                          </>
                        ) : (
                          <div className="sp-btn-row" style={{ marginTop: 0, flexWrap: 'wrap' }}>
                            {pay.receiptId && (
                              <button
                                type="button"
                                className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                                onClick={() => openPrintableReceiptWindow(pay.receiptId, onError)}
                              >
                                Receipt {pay.receiptNumber ? `(${pay.receiptNumber})` : ''}
                              </button>
                            )}
                            {pay.status === 'succeeded' && (
                              <button
                                type="button"
                                disabled={busyId === pay.id}
                                className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                                onClick={() => handleDecision(pay, 'refund_payment')}
                              >
                                Refund (Demo)
                              </button>
                            )}
                          </div>
                        )}
                        <button
                          type="button"
                          className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                          onClick={() => handleToggleHistory(pay)}
                        >
                          {expandedPayId === pay.id ? 'Hide History' : 'Verification History'}
                        </button>
                        {expandedPayId === pay.id && (
                          <div style={{ fontSize: '11.5px', padding: '8px', borderRadius: '8px', background: 'var(--sp-surface-soft, #f9fafb)', border: '1px solid var(--sp-border)' }}>
                            {(historyByPay[pay.id] || []).length === 0 ? (
                              <span>No history transitions recorded.</span>
                            ) : (
                              (historyByPay[pay.id] || []).map((h) => (
                                <div key={h.id} style={{ marginBottom: '4px' }}>
                                  <strong>{h.previousStatus || 'init'} → {h.newStatus}</strong>{' '}
                                  ({new Date(h.actionAt).toLocaleString()})
                                  {h.verificationNotes ? ` · ${h.verificationNotes}` : ''}
                                </div>
                              ))
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {showUnpaid && (
        <div className="sp-card-box sp-table-wrap">
          <h3 className="sp-h3" style={{ fontSize: '15px', marginBottom: '10px' }}>
            Approved Applications — No Payment Initiated ({unpaidApprovedApplications.length})
          </h3>
          {unpaidApprovedApplications.length === 0 ? (
            <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--sp-muted)' }}>
              All approved applications have an initiated or verified payment.
            </p>
          ) : (
            <table className="sp-table">
              <thead>
                <tr>
                  <th>Application Ref</th>
                  <th>Applicant</th>
                  <th>University &amp; Programme</th>
                  <th>Intake</th>
                  <th>Payment State</th>
                </tr>
              </thead>
              <tbody>
                {unpaidApprovedApplications.map((item) => (
                  <tr key={item.applicationId}>
                    <td style={{ fontWeight: 700 }}>{item.applicationRef}</td>
                    <td>
                      <div>{item.studentName}</div>
                      <small style={{ color: 'var(--sp-muted)' }}>{item.studentEmail}</small>
                    </td>
                    <td>
                      <div>{item.courseTitle}</div>
                      <small style={{ color: 'var(--sp-muted)' }}>{item.universityName || '—'}</small>
                    </td>
                    <td>{item.intakeLabel || '—'}</td>
                    <td>
                      <span className="sp-status-pill sp-status-pill--more_info_required">
                        No payment initiated
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
