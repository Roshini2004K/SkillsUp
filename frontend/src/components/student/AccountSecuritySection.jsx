import { useCallback, useEffect, useState } from 'react';
import OtpCodeInput from '../auth/OtpCodeInput';
import PasswordField from '../auth/PasswordField';
import CountryPhoneField from '../auth/CountryPhoneField';
import GoogleSignInWidget from '../auth/GoogleSignInWidget';
import {
  accountSecurityActionApi,
  fetchAccountSecurityApi,
  fetchAuthCapabilitiesApi,
} from '../../api/backendApi';
import { usePlatform } from '../../context/PlatformContext';

export default function AccountSecuritySection() {
  const { refreshBackendState } = usePlatform();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  // Contact change states
  const [emailChangeOpen, setEmailChangeOpen] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [emailOtp, setEmailOtp] = useState('');

  const [phoneChangeOpen, setPhoneChangeOpen] = useState(false);
  const [newCc, setNewCc] = useState('IN');
  const [newPhone, setNewPhone] = useState('');
  const [phoneOtpSent, setPhoneOtpSent] = useState(false);
  const [phoneOtp, setPhoneOtp] = useState('');

  // Change password states
  const [curPassword, setCurPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confPassword, setConfPassword] = useState('');

  // Google linking states
  const [caps, setCaps] = useState({ googleConfigured: false, googleClientId: null });
  const [googleLinkStep, setGoogleLinkStep] = useState('idle'); // 'idle' | 'reauth' | 'select_google'
  const [googleReauthPw, setGoogleReauthPw] = useState('');
  const [googleReauthToken, setGoogleReauthToken] = useState('');

  const loadSecurity = useCallback(async () => {
    setLoading(true);
    try {
      const [secRes, capRes] = await Promise.all([
        fetchAccountSecurityApi(),
        fetchAuthCapabilitiesApi().catch(() => ({ googleConfigured: false, googleClientId: null })),
      ]);
      setData(secRes);
      setCaps(capRes || { googleConfigured: false, googleClientId: null });
    } catch (err) {
      setError(err?.message || 'Unable to load account security details.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSecurity();
  }, [loadSecurity]);

  const handleRequestContactChange = async (channel) => {
    setError('');
    setSuccess('');
    setBusy(true);
    try {
      const payload =
        channel === 'email'
          ? { action: 'request_contact_change', channel: 'email', email: newEmail }
          : { action: 'request_contact_change', channel: 'sms', countryCode: newCc, phone: newPhone };
      const res = await accountSecurityActionApi(payload);
      if (channel === 'email') setEmailOtpSent(true);
      else setPhoneOtpSent(true);
      setSuccess(res?.message || 'Verification code initiated.');
    } catch (err) {
      setError(err?.message || 'Unable to send verification code.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmContactChange = async (channel) => {
    setError('');
    setSuccess('');
    setBusy(true);
    try {
      const payload =
        channel === 'email'
          ? { action: 'confirm_contact_change', channel: 'email', email: newEmail, code: emailOtp }
          : { action: 'confirm_contact_change', channel: 'sms', countryCode: newCc, phone: newPhone, code: phoneOtp };
      const res = await accountSecurityActionApi(payload);
      setSuccess(res?.message || 'Contact verified and updated.');
      if (channel === 'email') {
        setEmailChangeOpen(false);
        setEmailOtpSent(false);
        setEmailOtp('');
      } else {
        setPhoneChangeOpen(false);
        setPhoneOtpSent(false);
        setPhoneOtp('');
      }
      await loadSecurity();
      await refreshBackendState();
    } catch (err) {
      setError(err?.message || 'Verification failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (newPassword !== confPassword) {
      setError('New passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const res = await accountSecurityActionApi({
        action: 'change_password',
        currentPassword: curPassword,
        newPassword,
        confirmPassword: confPassword,
      });
      setCurPassword('');
      setNewPassword('');
      setConfPassword('');
      setData((prev) => ({ ...prev, sessions: res.sessions || prev?.sessions, recentActivity: res.recentActivity || prev?.recentActivity }));
      setSuccess(res?.message || 'Password updated and other sessions revoked.');
    } catch (err) {
      setError(err?.message || 'Unable to update password.');
    } finally {
      setBusy(false);
    }
  };

  const handleRevokeSession = async (sessionId) => {
    setError('');
    setSuccess('');
    setBusy(true);
    try {
      const res = await accountSecurityActionApi({ action: 'revoke_session', sessionId });
      setData((prev) => ({ ...prev, sessions: res.sessions || [], recentActivity: res.recentActivity || prev?.recentActivity }));
      setSuccess('Session revoked.');
    } catch (err) {
      setError(err?.message || 'Unable to revoke session.');
    } finally {
      setBusy(false);
    }
  };

  const handleRevokeOthers = async () => {
    setError('');
    setSuccess('');
    setBusy(true);
    try {
      const res = await accountSecurityActionApi({ action: 'revoke_other_sessions' });
      setData((prev) => ({ ...prev, sessions: res.sessions || [], recentActivity: res.recentActivity || prev?.recentActivity }));
      setSuccess('All other active sessions signed out.');
    } catch (err) {
      setError(err?.message || 'Unable to revoke other sessions.');
    } finally {
      setBusy(false);
    }
  };

  const handleStartGoogleLink = async () => {
    setError('');
    setSuccess('');
    if (data?.user?.hasPassword) {
      setGoogleReauthPw('');
      setGoogleReauthToken('');
      setGoogleLinkStep('reauth');
      return;
    }
    setBusy(true);
    try {
      const res = await accountSecurityActionApi({ action: 'verify_reauth' });
      setGoogleReauthToken(res?.reauthToken || '');
      setGoogleLinkStep('select_google');
    } catch (err) {
      setError(err?.message || 'Unable to initiate Google account linking.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyReauthForGoogle = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!googleReauthPw) {
      setError('Please enter your current password to continue.');
      return;
    }
    setBusy(true);
    try {
      const res = await accountSecurityActionApi({
        action: 'verify_reauth',
        currentPassword: googleReauthPw,
      });
      setGoogleReauthToken(res?.reauthToken || '');
      setGoogleReauthPw('');
      setGoogleLinkStep('select_google');
    } catch (err) {
      setError(err?.message || 'Password verification failed.');
      await loadSecurity();
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleLinkCredential = useCallback(
    async (credential) => {
      setError('');
      setSuccess('');
      setBusy(true);
      try {
        const res = await accountSecurityActionApi({
          action: 'link_google',
          credential,
          reauthToken: googleReauthToken,
        });
        setData((prev) => ({
          ...prev,
          user: res?.user || prev?.user,
          sessions: res?.sessions || prev?.sessions,
          recentActivity: res?.recentActivity || prev?.recentActivity,
        }));
        setGoogleLinkStep('idle');
        setGoogleReauthToken('');
        setSuccess(res?.message || 'Google account linked successfully.');
        await refreshBackendState();
      } catch (err) {
        setError(err?.message || 'Unable to link Google account.');
        await loadSecurity();
      } finally {
        setBusy(false);
      }
    },
    [googleReauthToken, loadSecurity, refreshBackendState]
  );

  const handleUnlinkGoogle = async () => {
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const res = await accountSecurityActionApi({ action: 'unlink_google' });
      setData((prev) => ({
        ...prev,
        user: res?.user || prev?.user,
        sessions: res?.sessions || prev?.sessions,
        recentActivity: res?.recentActivity || prev?.recentActivity,
      }));
      setSuccess(res?.message || 'Google account unlinked.');
      await refreshBackendState();
    } catch (err) {
      setError(err?.message || 'Unable to unlink Google.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <section className="sp-portal-card" style={{ padding: '1.5rem', marginTop: '1.5rem' }}>
        <p style={{ margin: 0, color: '#64748b' }}>Loading account security &amp; sessions...</p>
      </section>
    );
  }

  const user = data?.user || {};
  const sessions = data?.sessions || [];
  const activity = data?.recentActivity || [];
  const canUnlinkGoogle = Boolean(user.hasPassword || user.mobileVerified);

  return (
    <section className="sp-portal-card" style={{ padding: '1.5rem', marginTop: '1.5rem', display: 'grid', gap: '1.5rem' }}>
      <div>
        <h2 style={{ margin: '0 0 0.25rem', fontSize: '1.25rem', fontWeight: 800 }}>Account Security &amp; Verification</h2>
        <p style={{ margin: 0, fontSize: '0.88rem', color: '#475569' }}>
          Manage verified contact details, password, Google linking, and active sign-in sessions.
        </p>
      </div>

      {error && <div className="sp-portal-error" role="alert">{error}</div>}
      {success && <div className="sp-portal-success" role="status">{success}</div>}

      {/* Contact Verification Status */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
        <div style={{ border: '1px solid #e2e8f0', borderRadius: '0.85rem', padding: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
            <strong>Email Address</strong>
            <span className={`sp-portal-badge ${user.emailVerified ? 'sp-badge-success' : 'sp-badge-warning'}`}>
              {user.emailVerified ? 'Verified' : 'Unverified'}
            </span>
          </div>
          <div style={{ fontSize: '0.9rem', color: '#334155', marginBottom: '0.75rem' }}>{user.email || 'Not set'}</div>
          <button
            type="button"
            className="sp-portal-btn sp-portal-btn-ghost"
            style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}
            onClick={() => {
              setEmailChangeOpen((v) => !v);
              setNewEmail(user.email || '');
            }}
          >
            {user.emailVerified ? 'Change Verified Email' : 'Verify Email'}
          </button>

          {emailChangeOpen && (
            <div style={{ marginTop: '0.85rem', display: 'grid', gap: '0.6rem' }}>
              <input type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="New email address" />
              <button type="button" className="sp-portal-btn sp-portal-btn-primary" disabled={busy} onClick={() => handleRequestContactChange('email')}>
                Send Verification Code
              </button>
              {emailOtpSent && (
                <>
                  <OtpCodeInput id="sec-email-otp" value={emailOtp} onChange={setEmailOtp} />
                  <button type="button" className="sp-portal-btn sp-portal-btn-primary" disabled={busy || emailOtp.length < 6} onClick={() => handleConfirmContactChange('email')}>
                    Confirm Email
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        <div style={{ border: '1px solid #e2e8f0', borderRadius: '0.85rem', padding: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
            <strong>Mobile Number</strong>
            <span className={`sp-portal-badge ${user.mobileVerified ? 'sp-badge-success' : 'sp-badge-warning'}`}>
              {user.mobileVerified ? 'Verified' : 'Unverified'}
            </span>
          </div>
          <div style={{ fontSize: '0.9rem', color: '#334155', marginBottom: '0.75rem' }}>
            {user.normalizedPhone || user.phone || 'Not set'}
          </div>
          <button
            type="button"
            className="sp-portal-btn sp-portal-btn-ghost"
            style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}
            onClick={() => {
              setPhoneChangeOpen((v) => !v);
              setNewCc(user.countryCode || 'IN');
              setNewPhone(user.phone || '');
            }}
          >
            {user.mobileVerified ? 'Change Verified Mobile' : 'Verify Mobile'}
          </button>

          {phoneChangeOpen && (
            <div style={{ marginTop: '0.85rem', display: 'grid', gap: '0.6rem' }}>
              <CountryPhoneField idPrefix="sec-mob" countryCode={newCc} onCountryChange={setNewCc} phone={newPhone} onPhoneChange={setNewPhone} />
              <button type="button" className="sp-portal-btn sp-portal-btn-primary" disabled={busy} onClick={() => handleRequestContactChange('sms')}>
                Send SMS OTP
              </button>
              {phoneOtpSent && (
                <>
                  <OtpCodeInput id="sec-mob-otp" value={phoneOtp} onChange={setPhoneOtp} />
                  <button type="button" className="sp-portal-btn sp-portal-btn-primary" disabled={busy || phoneOtp.length < 6} onClick={() => handleConfirmContactChange('sms')}>
                    Confirm Mobile
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Password & Google Status */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
        <form className="sp-portal-form" onSubmit={handleChangePassword} style={{ border: '1px solid #e2e8f0', borderRadius: '0.85rem', padding: '1rem' }}>
          <h3 style={{ margin: '0 0 0.75rem', fontSize: '1rem', fontWeight: 700 }}>
            {user.hasPassword ? 'Change Password' : 'Set a Local Password'}
          </h3>
          {user.hasPassword && (
            <PasswordField id="sec-cur-pw" label="Current password" value={curPassword} onChange={(e) => setCurPassword(e.target.value)} autoComplete="current-password" />
          )}
          <PasswordField id="sec-new-pw" label="New password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" showStrength />
          <PasswordField id="sec-conf-pw" label="Confirm new password" value={confPassword} onChange={(e) => setConfPassword(e.target.value)} autoComplete="new-password" />
          <button type="submit" className="sp-portal-btn sp-portal-btn-primary" disabled={busy}>
            Update Password &amp; Sign Out Other Devices
          </button>
        </form>

        <div style={{ border: '1px solid #e2e8f0', borderRadius: '0.85rem', padding: '1rem', display: 'grid', gap: '0.75rem', alignContent: 'start' }}>
          <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>Connected Sign-In Methods</h3>
          <div style={{ fontSize: '0.88rem', color: '#334155', display: 'grid', gap: '0.25rem' }}>
            <div><strong>Password:</strong> {user.hasPassword ? 'Configured' : 'Not set (passwordless)'}</div>
            <div><strong>Google Identity:</strong> {user.googleLinked ? 'Linked' : 'Not linked'}</div>
            <div><strong>Mobile OTP:</strong> {user.mobileVerified ? 'Enabled (Verified)' : 'Pending verification'}</div>
          </div>

          {!user.googleLinked && googleLinkStep === 'idle' && (
            <button
              type="button"
              id="sec-link-google-btn"
              className="sp-portal-btn sp-portal-btn-primary"
              disabled={busy}
              onClick={handleStartGoogleLink}
            >
              Link Google Account
            </button>
          )}

          {!user.googleLinked && googleLinkStep === 'reauth' && (
            <form
              onSubmit={handleVerifyReauthForGoogle}
              style={{
                display: 'grid',
                gap: '0.65rem',
                padding: '0.85rem',
                background: 'var(--sp-surface-soft, #f8fafc)',
                borderRadius: '0.7rem',
                border: '1px solid var(--sp-border, #e2e8f0)',
              }}
            >
              <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--sp-ink, #0f172a)' }}>
                Confirm your current password to continue to Google account selection:
              </div>
              <PasswordField
                id="sec-google-reauth-pw"
                label="Current password"
                value={googleReauthPw}
                onChange={(e) => setGoogleReauthPw(e.target.value)}
                autoComplete="current-password"
              />
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button type="submit" className="sp-portal-btn sp-portal-btn-primary" disabled={busy}>
                  Verify &amp; Continue
                </button>
                <button
                  type="button"
                  className="sp-portal-btn sp-portal-btn-ghost"
                  disabled={busy}
                  onClick={() => {
                    setGoogleLinkStep('idle');
                    setGoogleReauthPw('');
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {!user.googleLinked && googleLinkStep === 'select_google' && (
            <div
              style={{
                display: 'grid',
                gap: '0.65rem',
                padding: '0.85rem',
                background: 'var(--sp-surface-soft, #f8fafc)',
                borderRadius: '0.7rem',
                border: '1px solid var(--sp-border, #e2e8f0)',
              }}
            >
              <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--sp-ink, #0f172a)' }}>
                Select the Google account you want to link to this SkillsPath profile:
              </div>
              <GoogleSignInWidget
                clientId={caps.googleClientId}
                configured={caps.googleConfigured}
                onCredential={handleGoogleLinkCredential}
                disabled={busy}
                label="Continue with Google"
              />
              <button
                type="button"
                className="sp-portal-btn sp-portal-btn-ghost"
                disabled={busy}
                onClick={() => {
                  setGoogleLinkStep('idle');
                  setGoogleReauthToken('');
                }}
              >
                Cancel
              </button>
            </div>
          )}

          {user.googleLinked && canUnlinkGoogle && (
            <button
              type="button"
              id="sec-unlink-google-btn"
              className="sp-portal-btn sp-portal-btn-ghost"
              disabled={busy}
              onClick={handleUnlinkGoogle}
            >
              Unlink Google Account
            </button>
          )}

          {user.googleLinked && !canUnlinkGoogle && (
            <p style={{ margin: 0, fontSize: '0.82rem', color: '#64748b' }}>
              Set a password or verify your mobile number before unlinking Google.
            </p>
          )}
        </div>
      </div>

      {/* Active Sessions */}
      <div style={{ border: '1px solid #e2e8f0', borderRadius: '0.85rem', padding: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>Active Sessions ({sessions.length})</h3>
          {sessions.length > 1 && (
            <button type="button" className="sp-portal-btn sp-portal-btn-ghost" style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }} disabled={busy} onClick={handleRevokeOthers}>
              Sign Out All Other Sessions
            </button>
          )}
        </div>
        <div style={{ display: 'grid', gap: '0.5rem' }}>
          {sessions.map((s) => (
            <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.6rem 0.75rem', background: 'var(--sp-surface-soft, #f8fafc)', border: '1px solid var(--sp-border, transparent)', borderRadius: '0.6rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div style={{ fontSize: '0.83rem' }}>
                <div style={{ fontWeight: 700, color: 'var(--sp-ink, #0f172a)' }}>
                  {s.ipAddress} {s.isCurrent && <span className="sp-portal-badge sp-badge-success" style={{ marginLeft: '0.35rem' }}>Current</span>}
                </div>
                <div style={{ color: 'var(--sp-muted, #64748b)' }}>{String(s.userAgent).slice(0, 80)}</div>
              </div>
              {!s.isCurrent && (
                <button type="button" className="sp-portal-btn sp-portal-btn-ghost" style={{ fontSize: '0.76rem', padding: '0.25rem 0.6rem' }} disabled={busy} onClick={() => handleRevokeSession(s.id)}>
                  Revoke
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Recent Login Activity */}
      {activity.length > 0 && (
        <div style={{ border: '1px solid #e2e8f0', borderRadius: '0.85rem', padding: '1rem' }}>
          <h3 style={{ margin: '0 0 0.65rem', fontSize: '1rem', fontWeight: 700 }}>Recent Security Activity</h3>
          <div style={{ display: 'grid', gap: '0.35rem', fontSize: '0.83rem', color: '#475569' }}>
            {activity.slice(0, 6).map((act, idx) => (
              <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span><strong>{act.eventType}</strong> ({act.ipAddress || 'local'})</span>
                <span>{new Date(act.createdAt).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
