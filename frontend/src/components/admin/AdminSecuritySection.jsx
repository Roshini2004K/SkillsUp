import { useState } from 'react';
import { adminChangePasswordApi, adminRegenerateRecoveryCodesApi } from '../../api/backendApi';

export function AdminSecuritySection({ user, recentActivity = [], onError, onNotice }) {
  const [currentCode, setCurrentCode] = useState('');
  const [newCodes, setNewCodes] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwSubmitting, setPwSubmitting] = useState(false);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    onError('');
    onNotice('');
    if (!currentPassword) {
      onError('Please enter your current password.');
      return;
    }
    if (newPassword.length < 8) {
      onError('New password must be at least 8 characters with at least one letter and one number.');
      return;
    }
    if (newPassword !== confirmPassword) {
      onError('New password and confirmation do not match.');
      return;
    }
    setPwSubmitting(true);
    try {
      const res = await adminChangePasswordApi({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onNotice(res?.message || 'Password updated successfully.');
    } catch (err) {
      onError(err?.message || 'Unable to update password.');
    } finally {
      setPwSubmitting(false);
    }
  };

  const handleRegenerate = async (e) => {
    e.preventDefault();
    onError('');
    onNotice('');
    if (!currentCode.trim()) {
      onError('Enter your current 6-digit authenticator code to regenerate recovery codes.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await adminRegenerateRecoveryCodesApi(currentCode.trim());
      setNewCodes(res?.recoveryCodes || []);
      setCurrentCode('');
      onNotice('New one-time recovery codes generated. Save them offline.');
    } catch (err) {
      onError(err?.message || 'Unable to regenerate recovery codes.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'grid', gap: '18px' }}>
      <section className="sp-card-box" style={{ display: 'grid', gap: '12px' }}>
        <h2 className="sp-h3" style={{ margin: 0 }}>
          Administrator Security &amp; Two-Factor Status
        </h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', fontSize: '13.5px' }}>
          <span>
            Role: <strong>{user?.isSuperAdmin ? 'Super Admin' : user?.role}</strong>
          </span>
          <span>
            TOTP 2FA: <strong>{user?.totpEnabled ? 'Active & Enforced' : 'Pending Enrollment'}</strong>
          </span>
          <span>
            CSRF Protection: <strong>Enabled</strong>
          </span>
        </div>

        <form onSubmit={handleRegenerate} style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'flex-end', marginTop: '6px' }}>
          <div className="sp-field" style={{ minWidth: '240px' }}>
            <label htmlFor="regen-totp">Regenerate Recovery Codes (Enter 6-digit TOTP)</label>
            <input
              id="regen-totp"
              type="text"
              inputMode="numeric"
              placeholder="123456"
              value={currentCode}
              onChange={(e) => setCurrentCode(e.target.value)}
            />
          </div>
          <button type="submit" className="sp-p-btn sp-p-btn--outline sp-p-btn--sm" disabled={submitting}>
            {submitting ? 'Generating...' : 'Regenerate Recovery Codes'}
          </button>
        </form>

        {newCodes.length > 0 && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
              gap: '8px',
              padding: '12px',
              borderRadius: '12px',
              background: 'var(--sp-bg)',
              border: '1px solid var(--sp-border)',
              fontFamily: 'monospace',
              fontWeight: 700,
            }}
          >
            {newCodes.map((c) => (
              <div key={c} style={{ textAlign: 'center', padding: '4px', background: 'var(--sp-surface-soft, #fff)', borderRadius: '6px' }}>
                {c}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="sp-card-box" style={{ display: 'grid', gap: '12px' }}>
        <h3 className="sp-h3" style={{ margin: 0 }}>
          Change Password
        </h3>
        <form onSubmit={handleChangePassword} style={{ display: 'grid', gap: '12px', maxWidth: '460px' }}>
          <div className="sp-field">
            <label htmlFor="admin-cur-pw">Current Password</label>
            <input
              id="admin-cur-pw"
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </div>
          <div className="sp-field">
            <label htmlFor="admin-new-pw">New Password (8+ chars, letter + number)</label>
            <input
              id="admin-new-pw"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
          <div className="sp-field">
            <label htmlFor="admin-confirm-pw">Confirm New Password</label>
            <input
              id="admin-confirm-pw"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>
          <div className="sp-btn-row" style={{ marginTop: 0 }}>
            <button type="submit" className="sp-p-btn sp-p-btn--primary sp-p-btn--sm" disabled={pwSubmitting}>
              {pwSubmitting ? 'Updating Password...' : 'Update Password'}
            </button>
          </div>
        </form>
      </section>

      {Boolean(user?.isSuperAdmin && user?.role === 'admin') && (
        <section className="sp-card-box sp-table-wrap">
          <h3 className="sp-h3" style={{ fontSize: '16px', marginBottom: '10px' }}>
            Security &amp; Administrative Audit Log
          </h3>
          {recentActivity.length === 0 ? (
            <p style={{ margin: 0 }}>No audit events recorded yet.</p>
          ) : (
            <table className="sp-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Event</th>
                  <th>Actor</th>
                  <th>Target</th>
                  <th>Outcome</th>
                  <th>IP</th>
                </tr>
              </thead>
              <tbody>
                {recentActivity.map((ev) => (
                  <tr key={ev.id}>
                    <td>{new Date(ev.createdAt).toLocaleString()}</td>
                    <td style={{ fontWeight: 700 }}>{ev.eventType}</td>
                    <td>
                      {ev.actorEmail || 'System'}
                      {ev.actorRole ? ` (${ev.actorRole})` : ''}
                    </td>
                    <td>{ev.targetType ? `${ev.targetType}: ${ev.targetId || '—'}` : '—'}</td>
                    <td>
                      <span className={`sp-status-pill sp-status-pill--${ev.status === 'failure' ? 'rejected' : ev.status === 'warning' ? 'more_info_required' : 'approved'}`}>
                        {ev.status}
                      </span>
                    </td>
                    <td>{ev.ipAddress || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}
    </div>
  );
}
