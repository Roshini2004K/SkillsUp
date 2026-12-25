export function AdminReportsSection({
  isSuperAdmin = false,
  reports = {},
  applicationStatusBreakdown = {},
  financialSummary = null,
}) {
  const byInstitution = reports?.enrolmentsByInstitution || [];
  const byProgramme = reports?.enrolmentsByProgramme || [];
  const candidateStats = reports?.candidateStats || {};
  const statusEntries = Object.entries(applicationStatusBreakdown || {});

  const financialByInstitutionMap = {};
  if (isSuperAdmin && Array.isArray(financialSummary?.byInstitution)) {
    financialSummary.byInstitution.forEach((row) => {
      if (!row?.universityId) return;
      if (!financialByInstitutionMap[row.universityId]) {
        financialByInstitutionMap[row.universityId] = [];
      }
      if (row.currency && row.verifiedPayments > 0) {
        financialByInstitutionMap[row.universityId].push(
          `${row.currency} ${Number(row.collectedAmount).toLocaleString()} (${row.verifiedPayments})`
        );
      }
    });
  }

  return (
    <div style={{ display: 'grid', gap: '18px' }}>
      <div className="sp-grid-2">
        <section className="sp-card-box">
          <h2 className="sp-h3" style={{ marginBottom: '12px' }}>Candidate Statistics</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '10px' }}>
            {[
              ['Total Candidates', candidateStats.totalCandidates ?? 0],
              ['Active Accounts', candidateStats.activeCandidates ?? 0],
              ['Suspended', candidateStats.suspendedCandidates ?? 0],
              ['With Applications', candidateStats.candidatesWithApplications ?? 0],
              ['Confirmed Enrolled', candidateStats.enrolledCandidates ?? 0],
            ].map(([label, val]) => (
              <div
                key={label}
                style={{ padding: '10px 12px', borderRadius: '12px', border: '1px solid var(--sp-border)' }}
              >
                <div style={{ fontSize: '12px', color: 'var(--sp-muted)', fontWeight: 600 }}>{label}</div>
                <div style={{ fontSize: '22px', fontWeight: 800, color: 'var(--sp-ink)' }}>{val}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="sp-card-box">
          <h2 className="sp-h3" style={{ marginBottom: '12px' }}>Application Statistics</h2>
          {statusEntries.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--sp-muted)' }}>No applications recorded yet.</p>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: '10px' }}>
              {statusEntries.map(([st, cnt]) => (
                <div
                  key={st}
                  style={{ padding: '10px 12px', borderRadius: '12px', border: '1px solid var(--sp-border)' }}
                >
                  <div style={{ fontSize: '12px', color: 'var(--sp-muted)', fontWeight: 600, textTransform: 'capitalize' }}>
                    {st.replace(/_/g, ' ')}
                  </div>
                  <div style={{ fontSize: '22px', fontWeight: 800 }}>{cnt}</div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {isSuperAdmin && financialSummary && (
        <section className="sp-card-box">
          <h2 className="sp-h3" style={{ marginBottom: '12px' }}>
            Payment &amp; Financial Reports (Super Admin Only)
          </h2>
          <div className="sp-grid-2">
            <div style={{ minWidth: 0 }}>
              <strong style={{ fontSize: '13px' }}>Collections by Currency</strong>
              {(financialSummary.byCurrency || []).length === 0 ? (
                <p style={{ fontSize: '13px', color: 'var(--sp-muted)' }}>No payments recorded yet.</p>
              ) : (
                <div className="sp-table-wrap" style={{ marginTop: '8px' }}>
                  <table className="sp-table">
                    <thead>
                      <tr>
                        <th>Currency</th>
                        <th>Verified</th>
                        <th>Pending</th>
                        <th>Failed</th>
                        <th>Collected Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {financialSummary.byCurrency.map((c) => (
                        <tr key={c.currency}>
                          <td style={{ fontWeight: 700 }}>{c.currency}</td>
                          <td>{c.succeededCount}</td>
                          <td>{c.pendingCount}</td>
                          <td>{c.failedCount}</td>
                          <td style={{ fontWeight: 700 }}>
                            {c.currency} {Number(c.collectedAmount).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div style={{ minWidth: 0 }}>
              <strong style={{ fontSize: '13px' }}>Official Receipts Summary</strong>
              {(financialSummary.receiptsByStatus || []).length === 0 ? (
                <p style={{ fontSize: '13px', color: 'var(--sp-muted)' }}>No receipts issued yet.</p>
              ) : (
                <div className="sp-table-wrap" style={{ marginTop: '8px' }}>
                  <table className="sp-table">
                    <thead>
                      <tr>
                        <th>Receipt Status</th>
                        <th>Count</th>
                        <th>Total Sum</th>
                      </tr>
                    </thead>
                    <tbody>
                      {financialSummary.receiptsByStatus.map((r) => (
                        <tr key={r.status}>
                          <td style={{ textTransform: 'capitalize', fontWeight: 700 }}>{r.status}</td>
                          <td>{r.count}</td>
                          <td>{Number(r.totalAmount).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      <section className="sp-card-box sp-table-wrap">
        <h2 className="sp-h3" style={{ marginBottom: '10px' }}>Institution-Wise Enrolments</h2>
        <table className="sp-table">
          <thead>
            <tr>
              <th>Institution</th>
              <th>Status</th>
              <th>Active Offerings</th>
              <th>Applications</th>
              <th>Confirmed Enrolments</th>
              {isSuperAdmin && <th>Verified Tuition Collected</th>}
            </tr>
          </thead>
          <tbody>
            {byInstitution.map((row) => (
              <tr key={row.universityId}>
                <td style={{ fontWeight: 700 }}>{row.universityName}</td>
                <td>{row.isActive ? 'Active' : 'Inactive'}</td>
                <td>{row.activeOfferings}</td>
                <td>{row.totalApplications}</td>
                <td style={{ fontWeight: 700 }}>{row.confirmedEnrolments}</td>
                {isSuperAdmin && (
                  <td>
                    {(financialByInstitutionMap[row.universityId] || []).join(' · ') || '—'}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="sp-card-box sp-table-wrap">
        <h2 className="sp-h3" style={{ marginBottom: '10px' }}>Programme-Wise Enrolments</h2>
        <table className="sp-table">
          <thead>
            <tr>
              <th>Programme</th>
              <th>Applications</th>
              <th>Confirmed Enrolments</th>
            </tr>
          </thead>
          <tbody>
            {byProgramme.map((row) => (
              <tr key={row.courseSlug}>
                <td style={{ fontWeight: 700 }}>{row.courseTitle}</td>
                <td>{row.totalApplications}</td>
                <td style={{ fontWeight: 700 }}>{row.confirmedEnrolments}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
