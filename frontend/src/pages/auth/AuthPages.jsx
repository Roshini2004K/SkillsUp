import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import { usePlatform } from '../../context/PlatformContext';
import { listSupportedCountries } from '../../services/countryCurrencyService';
import { authService, coursesService } from '../../services/domainServices';
import { loginUserApi, registerUserApi } from '../../api/backendApi';
import '../../styles/portalPages.css';

const PENDING_NEXT_KEY = 'skillspath_pending_auth_next';

function readPendingNext(location, searchParams) {
  const fromState = location.state?.from;
  const fromQuery = searchParams.get('next');
  const courseParam = searchParams.get('course');
  let stored = '';
  try {
    stored = window.sessionStorage.getItem(PENDING_NEXT_KEY) || '';
  } catch {}
  const raw = fromState || fromQuery || (courseParam ? `/apply?course=${encodeURIComponent(courseParam)}` : '') || stored;
  if (!raw || typeof raw !== 'string') return '';
  if (raw.startsWith('/apply')) {
    return raw.replace(/^\/apply/, '/student/apply');
  }
  return raw;
}

function extractCourseFromNext(nextPath) {
  if (!nextPath) return null;
  const qIdx = nextPath.indexOf('?');
  if (qIdx === -1) return null;
  const slug = new URLSearchParams(nextPath.slice(qIdx)).get('course');
  return slug ? coursesService.getCourseBySlugOrId(slug) : null;
}

function clearPendingNext() {
  try {
    window.sessionStorage.removeItem(PENDING_NEXT_KEY);
  } catch {}
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { setAuthenticatedUser, refresh } = usePlatform();

  const nextTarget = useMemo(() => readPendingNext(location, searchParams), [location, searchParams]);
  const pendingCourse = useMemo(() => extractCourseFromNext(nextTarget), [nextTarget]);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submitLogin = async (targetEmail, targetPassword, { previewOnly = false } = {}) => {
    setError('');
    setSubmitting(true);
    try {
      if (previewOnly) {
        authService.login(targetEmail, targetPassword);
        clearPendingNext();
        refresh();
        navigate(nextTarget || '/student', { replace: true });
        return;
      }

      const data = await loginUserApi({
        email: targetEmail.trim(),
        password: targetPassword,
      });
      setAuthenticatedUser(data?.user || null);
      clearPendingNext();
      navigate(nextTarget || '/student', { replace: true });
    } catch (err) {
      setError(err?.message || 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!submitting) {
      submitLogin(email, password);
    }
  };

  const registerHref = nextTarget ? `/register?next=${encodeURIComponent(nextTarget)}` : '/register';

  return (
    <div className="sp-shell sp-auth-wrap">
      <Header alwaysSolid />
      <main id="main-content" className="sp-auth-main">
        <section className="sp-auth-card" aria-labelledby="login-heading">
          <span className="sp-badge-pill">Learner Portal Sign In</span>
          <h1 id="login-heading" className="sp-h2">
            Sign in to SkillsPath
          </h1>
          <p style={{ color: 'var(--sp-muted)', fontSize: '14.5px', marginBottom: '18px' }}>
            Sign in with your registered SkillsPath account. Credentials are verified securely via
            our PHP &amp; MySQL authentication service.
          </p>

          {pendingCourse && (
            <div className="sp-notice-banner" role="status">
              Continuing application for: <strong>{pendingCourse.title}</strong>. Sign in or create
              your learner account to go straight to your application.
            </div>
          )}

          {error && (
            <div className="sp-notice-banner sp-notice-banner--err" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate style={{ display: 'grid', gap: '14px' }}>
            <div className="sp-field">
              <label htmlFor="login-email">Email address</label>
              <input
                id="login-email"
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="sp-field">
              <label htmlFor="login-password">Password</label>
              <input
                id="login-password"
                type="password"
                required
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: '13.5px',
              }}
            >
              <Link to="/forgot-password" style={{ color: 'var(--sp-accent)', fontWeight: 700 }}>
                Forgot password?
              </Link>
              <Link
                to={registerHref}
                state={nextTarget ? { from: nextTarget } : undefined}
                style={{ color: 'var(--sp-ink)', fontWeight: 700 }}
              >
                Create learner account →
              </Link>
            </div>

            <button
              type="submit"
              className="sp-p-btn sp-p-btn--primary"
              style={{ width: '100%' }}
              disabled={submitting}
            >
              {submitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <div className="sp-demo-accounts">
            <strong style={{ fontSize: '13px', display: 'block' }}>
              Local Browser Preview Only (Offline UI Walkthrough):
            </strong>
            <div className="sp-demo-btns">
              <button
                type="button"
                className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                onClick={() =>
                  submitLogin('priya.sharma@student.skillspath.edu', 'Student@123', {
                    previewOnly: true,
                  })
                }
              >
                Learner (India INR)
              </button>
              <button
                type="button"
                className="sp-p-btn sp-p-btn--outline sp-p-btn--sm"
                onClick={() =>
                  submitLogin('oliver.bennett@student.skillspath.edu', 'Student@123', {
                    previewOnly: true,
                  })
                }
              >
                Learner (UK GBP)
              </button>
            </div>
          </div>
        </section>
      </main>
      <Footer variant="navy" />
    </div>
  );
}

export function RegisterPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { setAuthenticatedUser } = usePlatform();
  const countries = listSupportedCountries();

  const nextTarget = useMemo(() => readPendingNext(location, searchParams), [location, searchParams]);
  const pendingCourse = useMemo(() => extractCourseFromNext(nextTarget), [nextTarget]);

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    countryCode: 'IN',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setError('');
    if (!form.fullName.trim() || form.fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await registerUserApi(form);
      setAuthenticatedUser(data?.user || null);
      clearPendingNext();
      navigate(nextTarget || '/student', { replace: true });
    } catch (err) {
      setError(err?.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const loginHref = nextTarget ? `/login?next=${encodeURIComponent(nextTarget)}` : '/login';

  return (
    <div className="sp-shell sp-auth-wrap">
      <Header alwaysSolid />
      <main id="main-content" className="sp-auth-main">
        <section className="sp-auth-card" aria-labelledby="register-heading">
          <span className="sp-badge-pill">Learner Registration</span>
          <h1 id="register-heading" className="sp-h2">
            Create your SkillsPath account
          </h1>
          <p style={{ color: 'var(--sp-muted)', fontSize: '14.5px', marginBottom: '18px' }}>
            Select your country to view market-specific tuition plans and complete your university
            admission application.
          </p>

          {pendingCourse && (
            <div className="sp-notice-banner" role="status">
              Selected Programme: <strong>{pendingCourse.title}</strong>. After signup you will go
              straight to this programme&apos;s admission application.
            </div>
          )}

          {error && (
            <div className="sp-notice-banner sp-notice-banner--err" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate style={{ display: 'grid', gap: '13px' }}>
            <div className="sp-field">
              <label htmlFor="reg-name">Full name</label>
              <input
                id="reg-name"
                type="text"
                value={form.fullName}
                onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                placeholder="e.g. Aarav Nair"
              />
            </div>

            <div className="sp-field">
              <label htmlFor="reg-email">Email address</label>
              <input
                id="reg-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="you@example.com"
              />
            </div>

            <div className="sp-grid-2">
              <div className="sp-field">
                <label htmlFor="reg-country">Country</label>
                <select
                  id="reg-country"
                  value={form.countryCode}
                  onChange={(e) => setForm((p) => ({ ...p, countryCode: e.target.value }))}
                >
                  {countries.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name} ({c.currency})
                    </option>
                  ))}
                </select>
              </div>

              <div className="sp-field">
                <label htmlFor="reg-phone">Phone number</label>
                <input
                  id="reg-phone"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="+91 98765 00000"
                />
              </div>
            </div>

            <div className="sp-grid-2">
              <div className="sp-field">
                <label htmlFor="reg-pass">Password</label>
                <input
                  id="reg-pass"
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                />
              </div>
              <div className="sp-field">
                <label htmlFor="reg-pass2">Confirm password</label>
                <input
                  id="reg-pass2"
                  type="password"
                  value={form.confirmPassword}
                  onChange={(e) => setForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                />
              </div>
            </div>

            <button
              type="submit"
              className="sp-p-btn sp-p-btn--primary"
              style={{ width: '100%' }}
              disabled={submitting}
            >
              {submitting ? 'Creating account...' : 'Create Student Account'}
            </button>

            <p style={{ textAlign: 'center', fontSize: '13.5px', color: 'var(--sp-muted)' }}>
              Already registered?{' '}
              <Link
                to={loginHref}
                state={nextTarget ? { from: nextTarget } : undefined}
                style={{ color: 'var(--sp-accent)', fontWeight: 700 }}
              >
                Sign in
              </Link>
            </p>
          </form>
        </section>
      </main>
      <Footer variant="navy" />
    </div>
  );
}

export function ForgotPasswordPage() {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [codeInput, setCodeInput] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [demoCode, setDemoCode] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleRequestCode = (event) => {
    event.preventDefault();
    setError('');
    try {
      const res = authService.requestPasswordResetDemo(email);
      setDemoCode(res.demoCode);
      setMessage(`Demo verification code generated: ${res.demoCode}`);
      setStep(2);
    } catch (err) {
      setError(err?.message || 'Unable to find account.');
    }
  };

  const handleReset = (event) => {
    event.preventDefault();
    setError('');
    if (codeInput.trim() !== demoCode) {
      setError('Invalid verification code.');
      return;
    }
    try {
      authService.resetPasswordDemo(email, newPassword);
      setStep(3);
    } catch (err) {
      setError(err?.message || 'Password reset failed.');
    }
  };

  return (
    <div className="sp-shell sp-auth-wrap">
      <Header alwaysSolid />
      <main id="main-content" className="sp-auth-main">
        <section className="sp-auth-card" aria-labelledby="forgot-heading">
          <span className="sp-badge-pill">Demo Password Recovery</span>
          <h1 id="forgot-heading" className="sp-h2">
            Reset your password
          </h1>

          {error && (
            <div className="sp-notice-banner sp-notice-banner--err" role="alert">
              {error}
            </div>
          )}
          {message && step === 2 && (
            <div className="sp-notice-banner sp-notice-banner--ok" role="status">
              {message}
            </div>
          )}

          {step === 1 && (
            <form onSubmit={handleRequestCode} style={{ display: 'grid', gap: '14px' }}>
              <div className="sp-field">
                <label htmlFor="fp-email">Registered email address</label>
                <input
                  id="fp-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="priya.sharma@student.skillspath.edu"
                />
              </div>
              <button type="submit" className="sp-p-btn sp-p-btn--primary">
                Send Demo Reset Code
              </button>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handleReset} style={{ display: 'grid', gap: '14px' }}>
              <div className="sp-field">
                <label htmlFor="fp-code">Verification Code</label>
                <input
                  id="fp-code"
                  type="text"
                  required
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  placeholder="DEMO-4829"
                />
              </div>
              <div className="sp-field">
                <label htmlFor="fp-newpass">New password (min 6 chars)</label>
                <input
                  id="fp-newpass"
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              <button type="submit" className="sp-p-btn sp-p-btn--primary">
                Update Password
              </button>
            </form>
          )}

          {step === 3 && (
            <div className="sp-notice-banner sp-notice-banner--ok">
              Password updated for <strong>{email}</strong>.{' '}
              <Link to="/login" style={{ color: 'var(--sp-accent-dark)', fontWeight: 700 }}>
                Sign in now →
              </Link>
            </div>
          )}
        </section>
      </main>
      <Footer variant="navy" />
    </div>
  );
}
