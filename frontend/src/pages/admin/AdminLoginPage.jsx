import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import BrandLogo from '../../components/BrandLogo';
import AuthAlert from '../../components/auth/AuthAlert';
import { usePlatform } from '../../context/PlatformContext';
import { adminLoginApi, adminVerify2faApi } from '../../api/backendApi';
import { isValidEmailFormat, normalizeAuthError } from '../../utils/authErrors';
import { generateQrMatrix } from '../../utils/qrCode';
import '../../styles/portalPages.css';

function LocalQrSvg({ uri }) {
  const matrix = useMemo(() => {
    if (!uri) return null;
    try {
      return generateQrMatrix(uri);
    } catch {
      return null;
    }
  }, [uri]);

  if (!matrix) {
    return null;
  }

  const size = matrix.length;
  const quiet = 4;
  const fullSize = size + quiet * 2;

  return (
    <svg
      width="184"
      height="184"
      viewBox={`0 0 ${fullSize} ${fullSize}`}
      role="img"
      aria-label="Authenticator TOTP setup QR code"
      style={{
        display: 'block',
        background: '#FFFFFF',
        borderRadius: '12px',
        border: '1.5px solid var(--sp-border)',
        padding: '4px',
      }}
    >
      <rect x="0" y="0" width={fullSize} height={fullSize} fill="#FFFFFF" />
      {matrix.map((row, r) =>
        row.map((cell, c) =>
          cell ? (
            <rect key={`${r}-${c}`} x={c + quiet} y={r + quiet} width="1" height="1" fill="#1B1145" />
          ) : null
        )
      )}
    </svg>
  );
}

export function AdminLoginPage() {
  const navigate = useNavigate();
  const { user, authLoading, setAuthenticatedUser } = usePlatform();

  const [step, setStep] = useState('credentials'); // 'credentials' | 'twofactor' | 'recovery_saved'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [challengeToken, setChallengeToken] = useState('');
  const [twoFaMode, setTwoFaMode] = useState('verify'); // 'verify' | 'enroll'
  const [enrollmentData, setEnrollmentData] = useState(null);
  const [totpCode, setTotpCode] = useState('');
  const [useRecoveryCode, setUseRecoveryCode] = useState(false);
  const [recoveryCodes, setRecoveryCodes] = useState([]);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [infoNotice, setInfoNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const clearFieldError = (field) => {
    setError('');
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  // If already authenticated as staff with a valid 2FA session, go straight to assigned portal
  useEffect(() => {
    if (!authLoading && user && ['admin', 'institution_admin'].includes(user.role) && step !== 'recovery_saved') {
      navigate(user.role === 'institution_admin' ? '/institution' : '/admin', { replace: true });
    }
  }, [authLoading, user, step, navigate]);

  const handleCredentialsSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setFieldErrors({});
    setInfoNotice('');

    const cleanEmail = email.trim().toLowerCase();
    const nextFieldErrors = {};
    if (!isValidEmailFormat(cleanEmail)) {
      nextFieldErrors.email = 'Please enter a valid administrator email address.';
    }
    if (!password) {
      nextFieldErrors.password = 'Please enter your administrator password.';
    }
    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      setError(Object.values(nextFieldErrors)[0]);
      return;
    }

    setSubmitting(true);
    try {
      const res = await adminLoginApi({ email: cleanEmail, password });
      setPassword('');
      if (res?.requiresTwoFactor && res?.challengeToken) {
        setChallengeToken(res.challengeToken);
        setTwoFaMode(res.mode === 'enroll' ? 'enroll' : 'verify');
        setEnrollmentData(res.enrollment || null);
        setTotpCode('');
        setUseRecoveryCode(false);
        setStep('twofactor');
        setInfoNotice(
          res.mode === 'enroll'
            ? 'First-time setup: scan the QR code with Google Authenticator, Microsoft Authenticator, or Authy, then confirm the 6-digit code.'
            : 'Enter the 6-digit verification code from your authenticator app.'
        );
      } else {
        setError('Unable to start two-factor verification. Please try again.');
      }
    } catch (err) {
      setPassword('');
      const norm = normalizeAuthError(err, 'Invalid email or password.');
      setError(norm.topMessage);
      setFieldErrors(norm.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyTwoFactor = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setFieldErrors({});

    const trimmedCode = totpCode.trim();
    if (!trimmedCode) {
      const msg = useRecoveryCode ? 'Please enter a recovery code.' : 'Please enter your 6-digit authenticator code.';
      setError(msg);
      setFieldErrors({ totpCode: msg });
      return;
    }

    setSubmitting(true);
    try {
      const res = await adminVerify2faApi({
        challengeToken,
        code: trimmedCode,
        useRecoveryCode,
      });
      const authedUser = res?.user || null;
      if (!authedUser) {
        setError('Verification succeeded, but profile could not be loaded.');
        return;
      }

      setAuthenticatedUser(authedUser);
      setChallengeToken('');
      setTotpCode('');

      if (Array.isArray(res?.recoveryCodes) && res.recoveryCodes.length > 0) {
        setRecoveryCodes(res.recoveryCodes);
        setStep('recovery_saved');
        return;
      }

      navigate(authedUser.role === 'institution_admin' ? '/institution' : '/admin', { replace: true });
    } catch (err) {
      const norm = normalizeAuthError(err, 'Two-factor verification failed.');
      setError(norm.topMessage);
      setFieldErrors((prev) => ({ ...prev, totpCode: norm.topMessage }));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopySecret = async () => {
    if (!enrollmentData?.secret) return;
    try {
      await navigator.clipboard.writeText(enrollmentData.secret);
      setCopiedSecret(true);
      setTimeout(() => setCopiedSecret(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <div className="sp-shell sp-auth-wrap" style={{ minHeight: '100vh', background: 'var(--sp-bg)' }}>
      <header
        style={{
          padding: '18px 24px',
          borderBottom: '1px solid var(--sp-border)',
          background: 'var(--sp-surface)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <Link to="/" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }} aria-label="SkillsPath Home">
            <BrandLogo size="md" />
          </Link>
          <span className="sp-badge-pill" style={{ marginBottom: 0 }}>
            Administration Portal
          </span>
        </div>
        <Link to="/" style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--sp-muted)', textDecoration: 'none' }}>
          ← Return to Public Site
        </Link>
      </header>

      <main id="main-content" className="sp-auth-main" style={{ padding: '40px 18px' }}>
        <section
          className="sp-auth-card"
          aria-labelledby="admin-login-heading"
          style={{ maxWidth: step === 'twofactor' && twoFaMode === 'enroll' ? '520px' : '460px' }}
        >
          <span className="sp-badge-pill">Restricted Security Access</span>
          <h1 id="admin-login-heading" className="sp-h2" style={{ marginBottom: '6px' }}>
            {step === 'credentials' && 'SkillsPath Admin Sign In'}
            {step === 'twofactor' && (twoFaMode === 'enroll' ? 'Enroll Two-Factor Authenticator' : 'Two-Factor Verification')}
            {step === 'recovery_saved' && 'Save Your Recovery Codes'}
          </h1>
          <p style={{ color: 'var(--sp-muted)', fontSize: '14px', marginBottom: '20px' }}>
            {step === 'credentials' &&
              'Authorized Super Admin, Institution Admin, and Admissions Advisor sign-in. Two-factor authentication is mandatory.'}
            {step === 'twofactor' &&
              (twoFaMode === 'enroll'
                ? 'Link an authenticator application before accessing the Admin Portal.'
                : 'Verify your identity with a time-based 6-digit code or one-time recovery code.')}
            {step === 'recovery_saved' &&
              'Store these one-time recovery codes in a secure offline location. They will not be shown again.'}
          </p>

          {error && <AuthAlert variant="error" message={error} />}

          {infoNotice && step !== 'recovery_saved' && (
            <div className="sp-notice-banner" role="status">
              {infoNotice}
            </div>
          )}

          {step === 'credentials' && (
            <form onSubmit={handleCredentialsSubmit} noValidate style={{ display: 'grid', gap: '15px' }}>
              <div className="sp-field">
                <label htmlFor="admin-login-email">Administrator Email</label>
                <input
                  id="admin-login-email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="admin@skillspath.edu"
                  aria-invalid={Boolean(fieldErrors.email)}
                  value={email}
                  style={fieldErrors.email ? { borderColor: '#dc2626', boxShadow: '0 0 0 3px rgba(220, 38, 38, 0.12)' } : undefined}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearFieldError('email');
                  }}
                />
                {fieldErrors.email && (
                  <div role="alert" style={{ fontSize: '0.78rem', color: '#dc2626', marginTop: '0.2rem', fontWeight: 500 }}>
                    {fieldErrors.email}
                  </div>
                )}
              </div>

              <div className="sp-field">
                <label htmlFor="admin-login-password">Password</label>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <input
                    id="admin-login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    placeholder="Enter your administrator password"
                    aria-invalid={Boolean(fieldErrors.password)}
                    value={password}
                    style={{
                      width: '100%',
                      paddingRight: '68px',
                      ...(fieldErrors.password ? { borderColor: '#dc2626', boxShadow: '0 0 0 3px rgba(220, 38, 38, 0.12)' } : {}),
                    }}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      clearFieldError('password');
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    style={{
                      position: 'absolute',
                      right: '10px',
                      background: 'transparent',
                      border: 0,
                      color: 'var(--sp-accent)',
                      fontSize: '12.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      padding: '4px 6px',
                    }}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="sp-p-btn sp-p-btn--primary"
                style={{ width: '100%' }}
                disabled={submitting}
              >
                {submitting ? 'Verifying credentials...' : 'Continue to Two-Factor Verification'}
              </button>

              <p style={{ fontSize: '12.5px', color: 'var(--sp-muted)', margin: '4px 0 0', lineHeight: 1.5 }}>
                Need account recovery? Contact the system owner to run the server-side CLI recovery tool (`backend/scripts/recover_admin.php`).
              </p>
            </form>
          )}

          {step === 'twofactor' && (
            <form onSubmit={handleVerifyTwoFactor} noValidate style={{ display: 'grid', gap: '16px' }}>
              {twoFaMode === 'enroll' && enrollmentData && (
                <div
                  style={{
                    border: '1.5px solid var(--sp-border)',
                    borderRadius: '16px',
                    padding: '16px',
                    background: 'var(--sp-bg)',
                    display: 'grid',
                    gap: '12px',
                    justifyItems: 'center',
                    textAlign: 'center',
                  }}
                >
                  <LocalQrSvg uri={enrollmentData.otpauthUri} />
                  <div style={{ width: '100%' }}>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--sp-muted)', marginBottom: '6px' }}>
                      Manual Setup Key ({enrollmentData.issuer})
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <code
                        style={{
                          fontFamily: 'monospace',
                          fontSize: '13px',
                          fontWeight: 700,
                          background: '#FFFFFF',
                          padding: '6px 10px',
                          borderRadius: '8px',
                          border: '1px solid var(--sp-border)',
                          letterSpacing: '0.08em',
                        }}
                      >
                        {enrollmentData.secret}
                      </code>
                      <button
                        type="button"
                        className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                        onClick={handleCopySecret}
                      >
                        {copiedSecret ? 'Copied' : 'Copy Key'}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="sp-field">
                <label htmlFor="admin-2fa-code">
                  {useRecoveryCode ? 'One-Time Recovery Code' : '6-Digit Authenticator Code'}
                </label>
                <input
                  id="admin-2fa-code"
                  type="text"
                  inputMode={useRecoveryCode ? 'text' : 'numeric'}
                  autoComplete="one-time-code"
                  autoFocus
                  placeholder={useRecoveryCode ? 'XXXX-XXXX' : '123456'}
                  maxLength={useRecoveryCode ? 16 : 8}
                  value={totpCode}
                  onChange={(e) => {
                    setTotpCode(e.target.value);
                    if (error) setError('');
                  }}
                  style={{ fontFamily: 'monospace', fontSize: '17px', letterSpacing: '0.16em' }}
                />
              </div>

              <button
                type="submit"
                className="sp-p-btn sp-p-btn--primary"
                style={{ width: '100%' }}
                disabled={submitting}
              >
                {submitting
                  ? 'Verifying...'
                  : twoFaMode === 'enroll'
                    ? 'Activate 2FA & Enter Admin Portal'
                    : 'Verify & Sign In'}
              </button>

              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', fontSize: '13px' }}>
                {twoFaMode === 'verify' && (
                  <button
                    type="button"
                    onClick={() => {
                      setUseRecoveryCode((v) => !v);
                      setTotpCode('');
                      setError('');
                    }}
                    style={{
                      background: 'none',
                      border: 0,
                      padding: 0,
                      color: 'var(--sp-accent)',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {useRecoveryCode ? 'Use 6-digit authenticator code instead' : 'Lost device? Use a recovery code'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setStep('credentials');
                    setChallengeToken('');
                    setEnrollmentData(null);
                    setTotpCode('');
                    setError('');
                    setInfoNotice('');
                  }}
                  style={{
                    background: 'none',
                    border: 0,
                    padding: 0,
                    color: 'var(--sp-muted)',
                    fontWeight: 700,
                    cursor: 'pointer',
                    marginLeft: 'auto',
                  }}
                >
                  ← Start over
                </button>
              </div>
            </form>
          )}

          {step === 'recovery_saved' && (
            <div style={{ display: 'grid', gap: '16px' }}>
              <div className="sp-notice-banner sp-notice-banner--ok">
                Two-factor authentication is now active on your administrator account.
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                  gap: '8px',
                  padding: '14px',
                  borderRadius: '14px',
                  border: '1.5px solid var(--sp-border)',
                  background: 'var(--sp-bg)',
                  fontFamily: 'monospace',
                  fontSize: '14px',
                  fontWeight: 700,
                }}
              >
                {recoveryCodes.map((code) => (
                  <div
                    key={code}
                    style={{
                      padding: '6px 10px',
                      background: '#FFFFFF',
                      borderRadius: '8px',
                      border: '1px solid var(--sp-border)',
                      textAlign: 'center',
                    }}
                  >
                    {code}
                  </div>
                ))}
              </div>
              <button
                type="button"
                className="sp-p-btn sp-p-btn--primary"
                style={{ width: '100%' }}
                onClick={() => navigate(user?.role === 'institution_admin' ? '/institution' : '/admin', { replace: true })}
              >
                I Have Saved My Recovery Codes — Continue to Portal
              </button>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
