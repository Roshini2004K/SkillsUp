import { useEffect, useMemo, useState } from 'react';
import {
  adjustAdminReceiptStatusApi,
  fetchAdminReceiptDetailApi,
  fetchAdminReceiptHtmlApi,
  fetchAdminReceiptsApi,
} from '../../api/backendApi';
import { openPrintableReceiptByFetcher } from '../../utils/printReceipt';

export async function openPrintableReceiptWindow(receiptId, onError) {
  return openPrintableReceiptByFetcher(fetchAdminReceiptHtmlApi, receiptId, onError);
}

export function AdminReceiptsSection({ initialReceipts = [], onError, onNotice, onRefresh }) {
  const [receipts, setReceipts] = useState(initialReceipts);
  const [loading, setLoading] = useState(false);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [univFilter, setUnivFilter] = useState('all');
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [adjustStatus, setAdjustStatus] = useState('adjusted');
  const [adjustNote, setAdjustNote] = useState('');
  const [saving, setSaving] = useState(false);

  const loadReceipts = async () => {
    setLoading(true);
    try {
      const res = await fetchAdminReceiptsApi();
      setReceipts(res?.receipts || []);
    } catch (err) {
      onError(err?.message || 'Unable to load official receipts.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialReceipts.length > 0) {
      setReceipts(initialReceipts);
    } else {
      loadReceipts();
    }
  }, [initialReceipts]);

  const universityOptions = useMemo(
    () => Array.from(new Set(receipts.map((r) => r.universityName).filter(Boolean))).sort(),
    [receipts]
  );

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return receipts.filter((r) => {
      if (statusFilter !== 'all' && r.receiptStatus !== statusFilter) return false;
      if (univFilter !== 'all' && r.universityName !== univFilter) return false;
      if (!term) return true;
      return (
        String(r.receiptNumber || '').toLowerCase().includes(term) ||
        String(r.transactionRef || '').toLowerCase().includes(term) ||
        String(r.candidateName || '').toLowerCase().includes(term) ||
        String(r.candidateEmail || '').toLowerCase().includes(term) ||
        String(r.applicationRef || '').toLowerCase().includes(term)
      );
    });
  }, [receipts, q, statusFilter, univFilter]);

  const handleInspect = async (receipt) => {
    onError('');
    try {
      const res = await fetchAdminReceiptDetailApi(receipt.id);
      setSelectedDetail(res);
      setAdjustStatus('adjusted');
      setAdjustNote('');
    } catch (err) {
      onError(err?.message || 'Unable to load receipt verification history.');
    }
  };

  const handleAdjust = async (e) => {
    e.preventDefault();
    if (!selectedDetail?.receipt) return;
    onError('');
    onNotice('');
    setSaving(true);
    try {
      const idempKey = `adj-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const res = await adjustAdminReceiptStatusApi(
        selectedDetail.receipt.id,
        adjustStatus,
        adjustNote,
        'administrative_adjustment',
        idempKey
      );
      onNotice(
        `Receipt ${res?.receipt?.receiptNumber || selectedDetail.receipt.receiptNumber} updated to ${adjustStatus} (original record preserved).`
      );
      setAdjustNote('');
      await loadReceipts();
      const refreshed = await fetchAdminReceiptDetailApi(selectedDetail.receipt.id);
      setSelectedDetail(refreshed);
      if (onRefresh) await onRefresh();
    } catch (err) {
      onError(err?.message || 'Unable to update receipt status.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: 'grid', gap: '16px' }}>
      <div className="sp-card-box" style={{ display: 'grid', gap: '12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h2 className="sp-h3" style={{ margin: 0 }}>Official Payment Receipts ({receipts.length})</h2>
            <small style={{ color: 'var(--sp-muted)' }}>
              Issued atomically on verified tuition payments. Original receipt records are immutable and preserved on status adjustment.
            </small>
          </div>
          <button
            type="button"
            className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
            onClick={loadReceipts}
          >
            Refresh Receipts
          </button>
        </div>

        <div className="sp-grid-3" style={{ gap: '10px' }}>
          <div className="sp-field">
            <label htmlFor="rcpt-search">Search Receipt / Candidate / Tx Ref</label>
            <input
              id="rcpt-search"
              type="search"
              placeholder="RCPT-..., candidate name, email, TXN-..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <div className="sp-field">
            <label htmlFor="rcpt-status">Receipt Status</label>
            <select
              id="rcpt-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All statuses</option>
              <option value="issued">Issued</option>
              <option value="adjusted">Adjusted</option>
              <option value="refunded">Refunded</option>
              <option value="voided">Voided</option>
            </select>
          </div>
          <div className="sp-field">
            <label htmlFor="rcpt-univ">Institution</label>
            <select
              id="rcpt-univ"
              value={univFilter}
              onChange={(e) => setUnivFilter(e.target.value)}
            >
              <option value="all">All Institutions</option>
              {universityOptions.map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="sp-card-box sp-table-wrap">
        {loading ? (
          <p style={{ margin: 0 }}>Loading official receipts...</p>
        ) : filtered.length === 0 ? (
          <p style={{ margin: 0 }}>No official receipts match this filter.</p>
        ) : (
          <table className="sp-table">
            <thead>
              <tr>
                <th>Receipt #</th>
                <th>Candidate &amp; Application</th>
                <th>Institution &amp; Programme</th>
                <th>Verified Amount</th>
                <th>Method &amp; Tx Ref</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id}>
                  <td>
                    <div style={{ fontWeight: 800 }}>{r.receiptNumber}</div>
                    <small style={{ color: 'var(--sp-muted)' }}>
                      Verified: {new Date(r.paymentVerifiedAt).toLocaleDateString()}
                    </small>
                  </td>
                  <td>
                    <div style={{ fontWeight: 700 }}>{r.candidateName}</div>
                    <small style={{ color: 'var(--sp-muted)' }}>
                      {r.candidateEmail} · {r.applicationRef}
                    </small>
                  </td>
                  <td>
                    <div>{r.courseTitle}</div>
                    <small style={{ color: 'var(--sp-muted)' }}>
                      {r.universityName}
                      {r.offeringCode ? ` (${r.offeringCode})` : ''}
                    </small>
                  </td>
                  <td style={{ fontWeight: 700 }}>
                    {r.currency} {Number(r.amountPaid).toLocaleString()}
                  </td>
                  <td>
                    <div>{r.transactionRef}</div>
                    <small style={{ color: 'var(--sp-muted)' }}>{r.paymentMethod}</small>
                  </td>
                  <td>
                    <span
                      className={`sp-status-pill sp-status-pill--${
                        r.receiptStatus === 'issued'
                          ? 'approved'
                          : r.receiptStatus === 'adjusted'
                            ? 'more_info_required'
                            : 'rejected'
                      }`}
                    >
                      {r.receiptStatus}
                    </span>
                  </td>
                  <td>
                    <div className="sp-btn-row" style={{ marginTop: 0 }}>
                      <button
                        type="button"
                        className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                        onClick={() => openPrintableReceiptWindow(r.id, onError)}
                      >
                        Printable / PDF
                      </button>
                      <button
                        type="button"
                        className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                        onClick={() => handleInspect(r)}
                      >
                        Details
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {selectedDetail?.receipt && (
        <section className="sp-card-box" aria-live="polite" style={{ display: 'grid', gap: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h3 className="sp-h3" style={{ margin: 0 }}>
                Receipt {selectedDetail.receipt.receiptNumber}
              </h3>
              <small style={{ color: 'var(--sp-muted)' }}>
                {selectedDetail.receipt.candidateName} ({selectedDetail.receipt.candidateEmail}) · {selectedDetail.receipt.currency}{' '}
                {Number(selectedDetail.receipt.amountPaid).toLocaleString()}
              </small>
            </div>
            <div className="sp-btn-row" style={{ marginTop: 0 }}>
              <button
                type="button"
                className="sp-p-btn sp-p-btn--primary sp-p-btn--sm"
                onClick={() => openPrintableReceiptWindow(selectedDetail.receipt.id, onError)}
              >
                Open Printable Receipt (Print to PDF)
              </button>
              <button
                type="button"
                className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                onClick={() => setSelectedDetail(null)}
              >
                Close
              </button>
            </div>
          </div>

          {selectedDetail.receipt.adjustmentNote && (
            <div style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--sp-border)', fontSize: '13px' }}>
              <strong>Latest Adjustment Note:</strong> {selectedDetail.receipt.adjustmentNote}
              {selectedDetail.receipt.adjustedAt ? ` (${new Date(selectedDetail.receipt.adjustedAt).toLocaleString()})` : ''}
            </div>
          )}

          {(selectedDetail.receipt.adjustments || []).length > 0 && (
            <div>
              <strong style={{ fontSize: '13px' }}>Immutable Adjustment History</strong>
              <ul style={{ margin: '6px 0 0', paddingLeft: '18px', fontSize: '13px' }}>
                {selectedDetail.receipt.adjustments.map((adj) => (
                  <li key={adj.id}>
                    <strong>{adj.previousStatus} → {adj.newStatus}</strong> ({adj.adjustmentType}) ·{' '}
                    {new Date(adj.createdAt).toLocaleString()} by {adj.actorName} — {adj.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <strong style={{ fontSize: '13px' }}>Payment Verification History</strong>
            {(selectedDetail.verificationHistory || []).length === 0 ? (
              <p style={{ margin: '6px 0 0', fontSize: '13px', color: 'var(--sp-muted)' }}>No transition logs.</p>
            ) : (
              <ul style={{ margin: '6px 0 0', paddingLeft: '18px', fontSize: '13px' }}>
                {selectedDetail.verificationHistory.map((h) => (
                  <li key={h.id}>
                    <strong>{h.previousStatus || 'init'} → {h.newStatus}</strong> ·{' '}
                    {new Date(h.actionAt).toLocaleString()} by {h.actionByName || h.actionByRole || 'System'}
                    {h.verificationNotes ? ` — ${h.verificationNotes}` : ''}
                    {h.auditReference ? ` [${h.auditReference}]` : ''}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <form onSubmit={handleAdjust} style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'flex-end', borderTop: '1px solid var(--sp-border)', paddingTop: '12px' }}>
            <div className="sp-field" style={{ minWidth: '150px' }}>
              <label htmlFor="rcpt-adj-status">Update Status</label>
              <select
                id="rcpt-adj-status"
                value={adjustStatus}
                onChange={(e) => setAdjustStatus(e.target.value)}
              >
                <option value="adjusted">adjusted</option>
                <option value="voided">voided</option>
              </select>
            </div>
            <div className="sp-field" style={{ flex: '1 1 260px' }}>
              <label htmlFor="rcpt-adj-note">Adjustment / Void Reason (min 5 chars; live gateway refunds disabled) *</label>
              <input
                id="rcpt-adj-note"
                required
                minLength={5}
                value={adjustNote}
                onChange={(e) => setAdjustNote(e.target.value)}
                placeholder="Reason for receipt adjustment or refund..."
              />
            </div>
            <button type="submit" disabled={saving} className="sp-p-btn sp-p-btn--outline sp-p-btn--sm">
              {saving ? 'Saving...' : 'Save Adjustment'}
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
