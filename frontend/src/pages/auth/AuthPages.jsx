import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import BrandLogo from '../../components/BrandLogo';
import OtpCodeInput from '../../components/auth/OtpCodeInput';
import PasswordField from '../../components/auth/PasswordField';
import CountryPhoneField from '../../components/auth/CountryPhoneField';
import GoogleSignInWidget from '../../components/auth/GoogleSignInWidget';
import AuthAlert from '../../components/auth/AuthAlert';
import {
  isValidEmailFormat,
  isValidPhoneDigits,
  normalizeAuthError,
  validatePasswordRequirements,
} from '../../utils/authErrors';
import { usePlatform } from '../../context/PlatformContext';
import {
  confirmPasswordResetApi,
  fetchAuthCapabilitiesApi,
  fetchInstitutionInviteApi,
  fetchSignupFlowApi,
  googleAuthApi,
  institutionInviteActionApi,
  loginUserApi,
  mobileLoginActionApi,
  registerUserApi,
  requestPasswordResetApi,
  signupFlowActionApi,
} from '../../api/backendApi';
import '../../styles/portalPages.css';
import './AuthSplit.css';

const PENDING_FLOW_STORAGE_KEY = 'sp_pending_signup_flow';
const INTENDED_PROGRAMME_KEY = 'sp_intended_programme';
const PENDING_NEXT_KEY = 'skillspath_pending_auth_next';

function formatCountdown(seconds) {
  const s = Math.max(0, Number(seconds) || 0);
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function getSafeRedirectTarget(searchParams, flowRedirect = '') {
  let pendingNext = '';
  try {
    pendingNext = window.sessionStorage.getItem(PENDING_NEXT_KEY) || '';
  } catch {}
  const raw =
    searchParams.get('next') ||
    searchParams.get('redirect') ||
    flowRedirect ||
    pendingNext ||
    '';
  try {
    window.sessionStorage.removeItem(PENDING_NEXT_KEY);
  } catch {}
  if (
    raw &&
    raw.startsWith('/') &&
    !raw.startsWith('//') &&
    !raw.startsWith('/admin') &&
    !raw.startsWith('/institution')
  ) {
    return raw;
  }
  return '/student';
}

function DeliveryStatusBanner({ channelLabel, delivery }) {
  if (!delivery) return null;
  if (delivery.sent) {
    return (
      <div className="sp-auth-alert sp-auth-alert-success" role="status">
        {channelLabel} verification code sent. Expires in {Math.round((delivery.expiresInSeconds || 600) / 60)} minutes.
      </div>
    );
  }
  if (delivery.configured === false || delivery.providerStatus === 'not_configured') {
    return (
      <div className="sp-auth-alert sp-auth-alert-warn" role="status">
        <strong>{channelLabel} delivery not configured locally:</strong>{' '}
        {delivery.providerError || `${channelLabel} provider credentials are not configured in backend/.env.`}
      </div>
    );
  }
  return (
    <div className="sp-auth-alert sp-auth-alert-error" role="alert">
      <strong>{channelLabel} delivery failed:</strong> {delivery.providerError || 'Unable to send verification code.'}
    </div>
  );
}

function UnifiedAuthPage({ initialMode = 'signin' }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { apiUser, backendHealth, refreshBackendState } = usePlatform();

  const [mode, setMode] = useState(initialMode); // 'signin' | 'signup'
  const [signinMethod, setSigninMethod] = useState('email'); // 'email' | 'mobile' | 'google'
  const [signupMethod, setSignupMethod] = useState('email'); // 'email' | 'google' | 'mobile'

  const [caps, setCaps] = useState({
    googleConfigured: false,
    googleClientId: null,
    smtpConfigured: false,
    smsConfigured: false,
    smsProvider: 'none',
  });

  // Shared feedback
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [accountExistsHint, setAccountExistsHint] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Email Sign In
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Mobile OTP Sign In
  const [mobLoginCc, setMobLoginCc] = useState('IN');
  const [mobLoginPhone, setMobLoginPhone] = useState('');
  const [mobLoginOtpSent, setMobLoginOtpSent] = useState(false);
  const [mobLoginMaskedPhone, setMobLoginMaskedPhone] = useState('');
  const [mobLoginCode, setMobLoginCode] = useState('');
  const [mobLoginDelivery, setMobLoginDelivery] = useState(null);
  const [mobLoginCooldown, setMobLoginCooldown] = useState(0);
  const [mobLoginExpiry, setMobLoginExpiry] = useState(0);
  const [mobLoginVerifyError, setMobLoginVerifyError] = useState('');

  // Email Signup fields
  const [regFirstName, setRegFirstName] = useState('');
  const [regLastName, setRegLastName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [regTerms, setRegTerms] = useState(false);
  const [regPrivacy, setRegPrivacy] = useState(false);

  // Google Signup completion fields
  const [googlePendingCred, setGooglePendingCred] = useState('');
  const [googleSignupToken, setGoogleSignupToken] = useState('');
  const [googleVerifiedInfo, setGoogleVerifiedInfo] = useState(null);
  const [googleTerms, setGoogleTerms] = useState(false);
  const [googlePrivacy, setGooglePrivacy] = useState(false);

  // Mobile Signup Step 1 & Step 3 fields
  const [mobSignCc, setMobSignCc] = useState('IN');
  const [mobSignPhone, setMobSignPhone] = useState('');
  const [mobSignName, setMobSignName] = useState('');
  const [mobSignEmail, setMobSignEmail] = useState('');
  const [mobSignPasswordless, setMobSignPasswordless] = useState(false);
  const [mobSignPassword, setMobSignPassword] = useState('');
  const [mobSignConfirm, setMobSignConfirm] = useState('');
  const [mobSignTerms, setMobSignTerms] = useState(false);

  // Active Pending Signup Flow
  const [activeFlow, setActiveFlow] = useState(null);
  const [savedResumableFlowId, setSavedResumableFlowId] = useState(() => {
    try {
      return window.sessionStorage.getItem(PENDING_FLOW_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [emailOtpInput, setEmailOtpInput] = useState('');
  const [smsOtpInput, setSmsOtpInput] = useState('');
  const [emailDelivery, setEmailDelivery] = useState(null);
  const [smsDelivery, setSmsDelivery] = useState(null);
  const [emailCooldown, setEmailCooldown] = useState(0);
  const [smsCooldown, setSmsCooldown] = useState(0);
  const [emailOtpExpiry, setEmailOtpExpiry] = useState(0);
  const [smsOtpExpiry, setSmsOtpExpiry] = useState(0);
  const [emailVerifyError, setEmailVerifyError] = useState('');
  const [smsVerifyError, setSmsVerifyError] = useState('');
  const [sendingChannel, setSendingChannel] = useState('');
  const [editingEmail, setEditingEmail] = useState(false);
  const [editEmailValue, setEditEmailValue] = useState('');
  const [editingPhone, setEditingPhone] = useState(false);
  const [editPhoneCc, setEditPhoneCc] = useState('IN');
  const [editPhoneValue, setEditPhoneValue] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const errorAlertRef = useRef(null);

  const clearFieldError = useCallback((...keys) => {
    setError('');
    setAccountExistsHint(false);
    setFieldErrors((prev) => {
      if (!prev || Object.keys(prev).length === 0) return prev;
      const next = { ...prev };
      let changed = false;
      for (const k of keys) {
        if (next[k]) {
          delete next[k];
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, []);

  const applyNormalizedError = useCallback((err, fallbackMsg) => {
    const norm = normalizeAuthError(err, fallbackMsg);
    setError(norm.topMessage);
    setFieldErrors(norm.fieldErrors);
    if (norm.isConflict) setAccountExistsHint(true);
    return norm;
  }, []);

  useEffect(() => {
    if (error && errorAlertRef.current) {
      errorAlertRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [error]);

  // Intended programme preservation
  const intendedProgramme = useMemo(() => {
    const qProg = searchParams.get('programme') || '';
    if (qProg) {
      try {
        window.sessionStorage.setItem(INTENDED_PROGRAMME_KEY, qProg);
      } catch {
        // ignore
      }
      return qProg;
    }
    try {
      return window.sessionStorage.getItem(INTENDED_PROGRAMME_KEY) || '';
    } catch {
      return '';
    }
  }, [searchParams]);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    fetchAuthCapabilitiesApi().then(setCaps).catch(() => {});
  }, []);

  useEffect(() => {
    if (apiUser) {
      const target = getSafeRedirectTarget(searchParams);
      if (apiUser.role === 'admin') {
        navigate('/admin', { replace: true });
      } else if (apiUser.role === 'institution_admin') {
        navigate('/institution', { replace: true });
      } else {
        navigate(target, { replace: true });
      }
    }
  }, [apiUser, navigate, searchParams]);

  // Countdown timers
  useEffect(() => {
    const timer = window.setInterval(() => {
      setMobLoginCooldown((v) => (v > 0 ? v - 1 : 0));
      setMobLoginExpiry((v) => (v > 0 ? v - 1 : 0));
      setEmailCooldown((v) => (v > 0 ? v - 1 : 0));
      setSmsCooldown((v) => (v > 0 ? v - 1 : 0));
      setEmailOtpExpiry((v) => (v > 0 ? v - 1 : 0));
      setSmsOtpExpiry((v) => (v > 0 ? v - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const persistFlow = useCallback((flowObj) => {
    setActiveFlow(flowObj);
    if (flowObj?.flowId) {
      try {
        window.sessionStorage.setItem(PENDING_FLOW_STORAGE_KEY, flowObj.flowId);
      } catch {
        // ignore
      }
      setSavedResumableFlowId(flowObj.flowId);
    }
  }, []);

  const clearFlow = useCallback(() => {
    setActiveFlow(null);
    setSavedResumableFlowId('');
    setEmailOtpInput('');
    setSmsOtpInput('');
    try {
      window.sessionStorage.removeItem(PENDING_FLOW_STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const finalizeAuthenticatedRedirect = useCallback(
    async (flowRedirect = '') => {
      clearFlow();
      await refreshBackendState();
      const target = getSafeRedirectTarget(searchParams, flowRedirect);
      navigate(target, { replace: true });
    },
    [clearFlow, navigate, refreshBackendState, searchParams]
  );

  useEffect(() => {
    if (window.location.hash === '#signup') {
      setMode('signup');
    } else if (window.location.hash === '#signin') {
      setMode('signin');
    }
  }, [location.hash]);

  const switchMode = (nextMode) => {
    setError('');
    setSuccess('');
    setFieldErrors({});
    setAccountExistsHint(false);
    setMobLoginVerifyError('');
    setEmailVerifyError('');
    setSmsVerifyError('');
    setMode(nextMode);
    const targetPath = nextMode === 'signup' ? '/register' : '/login';
    const targetHash = nextMode === 'signup' ? '#signup' : '#signin';
    if (location.pathname !== targetPath || location.hash !== targetHash) {
      navigate(`${targetPath}${location.search}${targetHash}`, { replace: true });
    }
  };

  // --- SIGN IN HANDLERS ---
  const handleEmailSignIn = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSuccess('');
    setFieldErrors({});
    setAccountExistsHint(false);

    const nextFieldErrors = {};
    if (!isValidEmailFormat(loginEmail)) {
      nextFieldErrors.email = 'Please enter a valid email address.';
    }
    if (!loginPassword) {
      nextFieldErrors.password = 'Please enter your password.';
    }
    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      setError(Object.values(nextFieldErrors)[0]);
      return;
    }

    setSubmitting(true);
    try {
      await loginUserApi({ email: loginEmail, password: loginPassword, rememberMe });
      setSuccess('Signed in successfully. Redirecting...');
      await finalizeAuthenticatedRedirect();
    } catch (err) {
      applyNormalizedError(err, 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMobileLoginSendOtp = async (e) => {
    if (e) e.preventDefault();
    if (submitting) return;
    setError('');
    setSuccess('');
    setFieldErrors({});
    setAccountExistsHint(false);
    setMobLoginVerifyError('');

    if (!isValidPhoneDigits(mobLoginPhone)) {
      const msg = 'Please enter a valid mobile number.';
      setFieldErrors({ phone: msg });
      setError(msg);
      return;
    }

    setSubmitting(true);
    try {
      const res = await mobileLoginActionApi({
        action: 'send_otp',
        countryCode: mobLoginCc,
        phone: mobLoginPhone,
      });
      setMobLoginOtpSent(true);
      setMobLoginMaskedPhone(res?.maskedPhone || mobLoginPhone);
      setMobLoginDelivery(res?.delivery || null);
      setMobLoginCooldown(res?.cooldownSeconds || 60);
      setMobLoginExpiry(res?.expiresInSeconds || 600);
      setSuccess(res?.message || 'OTP sent.');
    } catch (err) {
      applyNormalizedError(err, 'Unable to send mobile OTP.');
      if (err?.errors?.cooldownRemaining) {
        setMobLoginCooldown(Number(err.errors.cooldownRemaining) || 60);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleMobileLoginVerify = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSuccess('');
    setFieldErrors({});
    setMobLoginVerifyError('');

    if (String(mobLoginCode).replace(/\D/g, '').length < 6) {
      const msg = 'Please enter the 6-digit verification code.';
      setMobLoginVerifyError(msg);
      setFieldErrors({ otpCode: msg });
      setError(msg);
      return;
    }

    setSubmitting(true);
    try {
      await mobileLoginActionApi({
        action: 'verify_otp',
        countryCode: mobLoginCc,
        phone: mobLoginPhone,
        code: mobLoginCode,
        rememberMe,
      });
      setSuccess('Signed in with mobile OTP! Redirecting...');
      await finalizeAuthenticatedRedirect();
    } catch (err) {
      const norm = applyNormalizedError(err, 'OTP is incorrect. Please try again.');
      setMobLoginVerifyError(norm.topMessage);
      setFieldErrors((prev) => ({ ...prev, otpCode: norm.topMessage }));
      if (norm.reason === 'CODE_EXPIRED') {
        setMobLoginExpiry(0);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignInCredential = useCallback(
    async (credential) => {
      setError('');
      setSuccess('');
      setFieldErrors({});
      setAccountExistsHint(false);
      setSubmitting(true);
      try {
        const res = await googleAuthApi(credential, rememberMe);
        if (res?.needsSignupCompletion) {
          // New Google user -> transition cleanly to Google Signup consent step
          setMode('signup');
          setSignupMethod('google');
          setGooglePendingCred(credential);
          setGoogleSignupToken(res.googleSignupToken || '');
          setGoogleVerifiedInfo({ email: res.email, fullName: res.fullName });
          setSuccess('Google email verified. Accept the Terms of Use and Privacy Policy to complete registration.');
          return;
        }
        setSuccess('Signed in with Google! Redirecting...');
        await finalizeAuthenticatedRedirect();
      } catch (err) {
        applyNormalizedError(err, 'Google authentication failed. Please try again.');
      } finally {
        setSubmitting(false);
      }
    },
    [applyNormalizedError, finalizeAuthenticatedRedirect, rememberMe]
  );

  // --- SIGN UP HANDLERS ---
  const handleStartEmailSignup = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSuccess('');
    setFieldErrors({});
    setAccountExistsHint(false);

    const nextFieldErrors = {};
    if (regFirstName.trim().length < 1) {
      nextFieldErrors.firstName = 'First name is required.';
    }
    if (regLastName.trim().length < 1) {
      nextFieldErrors.lastName = 'Last name is required.';
    }
    if (!isValidEmailFormat(regEmail)) {
      nextFieldErrors.email = 'Please enter a valid email address.';
    }
    const pwErr = validatePasswordRequirements(regPassword);
    if (pwErr) {
      nextFieldErrors.password = pwErr;
    }
    if (!regConfirm || regPassword !== regConfirm) {
      nextFieldErrors.confirmPassword = 'Password and confirm password do not match.';
    }
    if (!regTerms) {
      nextFieldErrors.termsAccepted = 'You must accept the Terms of Use.';
    }
    if (!regPrivacy) {
      nextFieldErrors.privacyAccepted = 'You must accept the Privacy Policy.';
    }
    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      setError(Object.values(nextFieldErrors)[0]);
      return;
    }

    setSubmitting(true);
    try {
      const fullName = `${regFirstName.trim()} ${regLastName.trim()}`.trim();
      await registerUserApi({
        firstName: regFirstName.trim(),
        lastName: regLastName.trim(),
        fullName,
        email: regEmail,
        password: regPassword,
        confirmPassword: regConfirm,
        termsAccepted: regTerms,
        privacyAccepted: regPrivacy,
      });
      setSuccess('Account created successfully! Redirecting to your portal...');
      await finalizeAuthenticatedRedirect();
    } catch (err) {
      applyNormalizedError(err, 'Unable to complete registration.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignupCredential = useCallback(async (credential) => {
    setError('');
    setSuccess('');
    setFieldErrors({});
    setAccountExistsHint(false);
    setSubmitting(true);
    try {
      const res = await googleAuthApi(credential, true);
      if (res?.needsSignupCompletion) {
        setGooglePendingCred(credential);
        setGoogleSignupToken(res.googleSignupToken || '');
        setGoogleVerifiedInfo({ email: res.email, fullName: res.fullName });
        setSuccess('Google account verified. Accept the Terms of Use and Privacy Policy to finish registration.');
      } else {
        setSuccess('Signed in to your existing Google-linked account.');
        await finalizeAuthenticatedRedirect();
      }
    } catch (err) {
      applyNormalizedError(err, 'Google authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }, [applyNormalizedError, finalizeAuthenticatedRedirect]);

  const handleCompleteGoogleSignupStep = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSuccess('');
    setFieldErrors({});
    setAccountExistsHint(false);

    const nextFieldErrors = {};
    if (!googleTerms) {
      nextFieldErrors.termsAccepted = 'You must accept the Terms of Use.';
    }
    if (!googlePrivacy) {
      nextFieldErrors.privacyAccepted = 'You must accept the Privacy Policy.';
    }
    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      setError(Object.values(nextFieldErrors)[0]);
      return;
    }

    setSubmitting(true);
    try {
      const res = await signupFlowActionApi({
        action: 'start_google',
        credential: googlePendingCred,
        googleSignupToken,
        termsAccepted: googleTerms,
        privacyAccepted: googlePrivacy,
        intendedProgrammeId: intendedProgramme,
        redirectTo: searchParams.get('next') || searchParams.get('redirect') || '',
      });
      if (res?.completed || res?.activated) {
        clearFlow();
        setGoogleVerifiedInfo(null);
        setSuccess('Google account created! Redirecting to your portal...');
        await finalizeAuthenticatedRedirect();
        return;
      }
      persistFlow(res);
    } catch (err) {
      applyNormalizedError(err, 'Unable to continue Google registration.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartMobileSignup = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSuccess('');
    setFieldErrors({});
    setAccountExistsHint(false);

    if (!isValidPhoneDigits(mobSignPhone)) {
      const msg = 'Please enter a valid mobile number.';
      setFieldErrors({ phone: msg });
      setError(msg);
      return;
    }

    setSubmitting(true);
    try {
      const res = await signupFlowActionApi({
        action: 'start_mobile',
        countryCode: mobSignCc,
        phone: mobSignPhone,
        intendedProgrammeId: intendedProgramme,
        redirectTo: searchParams.get('next') || searchParams.get('redirect') || '',
      });
      if (res?.completed || res?.activated) {
        clearFlow();
        setGoogleVerifiedInfo(null);
        setSuccess('Google account created! Redirecting to your portal...');
        await finalizeAuthenticatedRedirect();
        return;
      }
      persistFlow(res);
      setSmsDelivery(res?.delivery?.sms || null);
      setSmsCooldown(res?.delivery?.sms?.sent ? (res?.delivery?.sms?.cooldownSeconds || 60) : 0);
      setSmsOtpExpiry(res?.delivery?.sms?.sent ? (res?.delivery?.sms?.expiresInSeconds || 600) : 0);
      setSmsVerifyError('');
      setSuccess('Verify your mobile number to proceed.');
    } catch (err) {
      applyNormalizedError(err, 'Unable to start mobile registration.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteMobileProfile = async (e) => {
    e.preventDefault();
    if (!activeFlow || submitting) return;
    setError('');
    setSuccess('');
    setFieldErrors({});
    setAccountExistsHint(false);

    const nextFieldErrors = {};
    if (mobSignName.trim().length < 2) {
      nextFieldErrors.fullName = 'Full name must be at least 2 characters.';
    }
    if (!isValidEmailFormat(mobSignEmail)) {
      nextFieldErrors.email = 'Please enter a valid email address.';
    }
    if (!mobSignPasswordless) {
      const pwErr = validatePasswordRequirements(mobSignPassword);
      if (pwErr) nextFieldErrors.password = pwErr;
      if (!mobSignConfirm || mobSignPassword !== mobSignConfirm) {
        nextFieldErrors.confirmPassword = 'Password and confirm password do not match.';
      }
    }
    if (!mobSignTerms) {
      nextFieldErrors.termsAccepted = 'You must accept the Terms of Use and Privacy Policy.';
    }
    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      setError(Object.values(nextFieldErrors)[0]);
      return;
    }

    setSubmitting(true);
    try {
      const res = await signupFlowActionApi({
        action: 'complete_mobile_profile',
        flowId: activeFlow.flowId,
        fullName: mobSignName,
        email: mobSignEmail,
        passwordless: mobSignPasswordless,
        password: mobSignPassword,
        confirmPassword: mobSignConfirm,
        termsAccepted: mobSignTerms,
      });
      if (res?.completed || res?.activated) {
        clearFlow();
        setGoogleVerifiedInfo(null);
        setSuccess('Google account created! Redirecting to your portal...');
        await finalizeAuthenticatedRedirect();
        return;
      }
      persistFlow(res);
      setEmailDelivery(res?.delivery?.email || null);
      setEmailCooldown(res?.delivery?.email?.sent ? (res?.delivery?.email?.cooldownSeconds || 60) : 0);
      setEmailOtpExpiry(res?.delivery?.email?.sent ? (res?.delivery?.email?.expiresInSeconds || 600) : 0);
      setEmailVerifyError('');
      setSuccess('Now verify your email address to activate your account.');
    } catch (err) {
      applyNormalizedError(err, 'Unable to save profile details.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifySignupCode = async (channel, code) => {
    if (!activeFlow || submitting) return;
    setError('');
    setSuccess('');
    setFieldErrors({});
    if (channel === 'email') setEmailVerifyError('');
    else setSmsVerifyError('');
    setSubmitting(true);
    try {
      const res = await signupFlowActionApi({
        action: 'verify_code',
        flowId: activeFlow.flowId,
        channel,
        code,
      });
      if (res?.activated) {
        setSuccess('Your SkillsPath account is verified and active! Redirecting...');
        await finalizeAuthenticatedRedirect(res.redirectTo || '');
        return;
      }
      if (res?.completed || res?.activated) {
        clearFlow();
        setGoogleVerifiedInfo(null);
        setSuccess('Google account created! Redirecting to your portal...');
        await finalizeAuthenticatedRedirect();
        return;
      }
      persistFlow(res);
      setSuccess(channel === 'email' ? 'Email verified successfully!' : 'Mobile number verified successfully!');
    } catch (err) {
      const norm = applyNormalizedError(err, 'OTP is incorrect. Please try again.');
      if (channel === 'email') {
        setEmailVerifyError(norm.topMessage);
        if (norm.reason === 'CODE_EXPIRED') setEmailOtpExpiry(0);
      } else {
        setSmsVerifyError(norm.topMessage);
        if (norm.reason === 'CODE_EXPIRED') setSmsOtpExpiry(0);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendSignupCode = async (channel) => {
    if (!activeFlow) return;
    setError('');
    setSuccess('');
    if (channel === 'email') setEmailVerifyError('');
    else setSmsVerifyError('');
    setSendingChannel(channel);
    setSubmitting(true);
    try {
      const res = await signupFlowActionApi({
        action: 'resend_code',
        flowId: activeFlow.flowId,
        channel,
      });
      const del = res?.delivery?.[channel] || null;
      if (channel === 'email') {
        setEmailDelivery(del);
        setEmailCooldown(del?.cooldownSeconds || 60);
        setEmailOtpExpiry(del?.expiresInSeconds || 600);
      } else {
        setSmsDelivery(del);
        setSmsCooldown(del?.cooldownSeconds || 60);
        setSmsOtpExpiry(del?.expiresInSeconds || 600);
      }
      setSuccess(`New ${channel === 'email' ? 'email' : 'SMS'} verification code sent.`);
    } catch (err) {
      setError(err?.message || 'Unable to resend code right now.');
      if (err?.errors?.delivery?.[channel]) {
        if (channel === 'email') setEmailDelivery(err.errors.delivery[channel]);
        else setSmsDelivery(err.errors.delivery[channel]);
      }
      if (err?.errors?.cooldownRemaining) {
        const wait = Number(err.errors.cooldownRemaining) || 60;
        if (channel === 'email') setEmailCooldown(wait);
        else setSmsCooldown(wait);
      }
    } finally {
      setSendingChannel('');
      setSubmitting(false);
    }
  };

  const handleChangePendingContact = async (channel) => {
    if (!activeFlow) return;
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      const payload =
        channel === 'email'
          ? { action: 'change_contact', flowId: activeFlow.flowId, channel: 'email', email: editEmailValue }
          : { action: 'change_contact', flowId: activeFlow.flowId, channel: 'sms', countryCode: editPhoneCc, phone: editPhoneValue };
      const res = await signupFlowActionApi(payload);
      if (res?.completed || res?.activated) {
        clearFlow();
        setGoogleVerifiedInfo(null);
        setSuccess('Google account created! Redirecting to your portal...');
        await finalizeAuthenticatedRedirect();
        return;
      }
      persistFlow(res);
      if (channel === 'email') {
        setEditingEmail(false);
        setEmailOtpInput('');
        setEmailDelivery(res?.delivery?.email || null);
        setEmailCooldown(res?.delivery?.email?.cooldownSeconds || 60);
      } else {
        setEditingPhone(false);
        setSmsOtpInput('');
        setSmsDelivery(res?.delivery?.sms || null);
        setSmsCooldown(res?.delivery?.sms?.cooldownSeconds || 60);
      }
      setSuccess(res?.message || 'Contact updated and new verification code issued.');
    } catch (err) {
      setError(err?.message || 'Unable to update contact detail.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResumeFlow = async () => {
    if (!savedResumableFlowId) return;
    setError('');
    setSubmitting(true);
    try {
      const res = await fetchSignupFlowApi(savedResumableFlowId);
      setMode('signup');
      setSignupMethod(res.signupMethod || 'email');
      if (res?.completed || res?.activated) {
        clearFlow();
        setGoogleVerifiedInfo(null);
        setSuccess('Google account created! Redirecting to your portal...');
        await finalizeAuthenticatedRedirect();
        return;
      }
      persistFlow(res);
      setSuccess('Resumed your pending registration.');
    } catch {
      clearFlow();
      setError('Previous registration session expired. Please start a new signup.');
    } finally {
      setSubmitting(false);
    }
  };

  const stageMode = mode === 'signup' ? 'register' : 'login';

  const brandMarkSvg = (
    <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <path d="M14 4L2 10L14 16L26 10L14 4Z" fill="#6D28D9" />
      <path d="M6.5 13.5V19.2C6.5 21.4 9.9 23.2 14 23.2C18.1 23.2 21.5 21.4 21.5 19.2V13.5L14 17.2L6.5 13.5Z" fill="#5B21B6" />
      <path d="M24 11.2V18.5" stroke="#7C3AED" strokeWidth="2" strokeLinecap="round" />
      <circle cx="24" cy="19.5" r="1.5" fill="#7C3AED" />
    </svg>
  );

  const renderSharedBanners = () => (
    <>
      {intendedProgramme && (
        <div
          className="sp-auth-alert"
          style={{
            background: '#f5f3ff',
            border: '1px solid #ddd6fe',
            color: '#4c1d95',
            marginBottom: '0.9rem',
            fontSize: '0.84rem',
          }}
        >
          Continuing toward programme: <strong>{intendedProgramme}</strong>. Your destination is saved for after sign-in.
        </div>
      )}

      {backendHealth.checked && !backendHealth.ok && (
        <div className="sp-portal-error" role="alert" style={{ marginBottom: '0.9rem' }}>
          SkillsPath backend API is currently unreachable. Please start the PHP/MySQL server.
        </div>
      )}

      {error && (
        <AuthAlert ref={errorAlertRef} variant="error" message={error}>
          {accountExistsHint && mode === 'signup' && (
            <button
              type="button"
              className="sp-portal-btn sp-portal-btn-ghost"
              style={{ marginTop: '0.45rem', padding: '0.28rem 0.65rem', fontSize: '0.78rem' }}
              onClick={() => switchMode('signin')}
            >
              Sign in to existing account →
            </button>
          )}
        </AuthAlert>
      )}
      {success && <AuthAlert variant="success" message={success} />}
    </>
  );

  return (
    <div className="auth-modal-backdrop">
      <div className="stage" data-m={stageMode}>
      {/* ==================== LEFT FORM AREA (.fm) ==================== */}
      <main className="fm">
        {/* ---------- SIGN IN PAGE (.pg.p1) ---------- */}
        <section className="pg p1" aria-label="Sign In" aria-hidden={stageMode !== 'login'}>
          <div className="pg-inner">
            <div className="sp-split-brand-row">
              <Link to="/" className="sp-split-brand">
                {brandMarkSvg}
                <span>SkillsPath</span>
              </Link>
              <Link to="/" className="sp-split-home-link">
                ← Home
              </Link>
            </div>

            <h1 className="sp-split-title">Sign In</h1>
            <p className="sp-split-subtitle">
              Welcome back! Please enter your details to access your learning portal.
            </p>

            {mode === 'signin' && renderSharedBanners()}

            <form className="sp-split-form" onSubmit={handleEmailSignIn} noValidate>
                <div className="sp-split-field">
                  <label htmlFor="login-email" className="sp-split-label">
                    Email Address
                  </label>
                  <div className="sp-split-input-wrap">
                    <span className="sp-split-input-icon" aria-hidden="true">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="2" y="4" width="20" height="16" rx="3" />
                        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                      </svg>
                    </span>
                    <input
                      id="login-email"
                      type="email"
                      required
                      aria-invalid={Boolean(fieldErrors.email)}
                      aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
                      className={`sp-split-input${fieldErrors.email ? ' is-error' : ''}`}
                      value={loginEmail}
                      onChange={(e) => {
                        setLoginEmail(e.target.value);
                        clearFieldError('email');
                      }}
                      placeholder="student@skillspath.com"
                      autoComplete="email"
                    />
                  </div>
                  {fieldErrors.email && (
                    <div id="login-email-error" className="sp-field-error" role="alert">
                      {fieldErrors.email}
                    </div>
                  )}
                </div>

                <div className="sp-split-field">
                  <div className="sp-split-label-row">
                    <label htmlFor="login-password" className="sp-split-label">
                      Password
                    </label>
                    <Link to="/forgot-password" className="sp-split-forgot">
                      Forgot password?
                    </Link>
                  </div>
                  <div className="sp-split-input-wrap">
                    <span className="sp-split-input-icon" aria-hidden="true">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="11" width="18" height="11" rx="2" />
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                      </svg>
                    </span>
                    <input
                      id="login-password"
                      type={showLoginPassword ? 'text' : 'password'}
                      required
                      aria-invalid={Boolean(fieldErrors.password)}
                      aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
                      className={`sp-split-input sp-split-input-pw${fieldErrors.password ? ' is-error' : ''}`}
                      value={loginPassword}
                      onChange={(e) => {
                        setLoginPassword(e.target.value);
                        clearFieldError('password');
                      }}
                      placeholder="••••••••••••"
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      className="sp-split-pw-toggle"
                      onClick={() => setShowLoginPassword((v) => !v)}
                      aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                    >
                      {showLoginPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                  {fieldErrors.password && (
                    <div id="login-password-error" className="sp-field-error" role="alert">
                      {fieldErrors.password}
                    </div>
                  )}
                </div>

                <div className="sp-split-action-row">
                  <label className="sp-split-check" htmlFor="login-remember">
                    <input
                      id="login-remember"
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                    />
                    <span>Keep me signed in</span>
                  </label>

                  <button type="submit" className="sp-split-submit" disabled={submitting}>
                    {submitting ? 'Signing in...' : 'Sign In →'}
                  </button>
                </div>
              </form>

            <div className="sp-split-divider">
              <span>or sign in with</span>
            </div>

            <div className="sp-split-google-box">
              <GoogleSignInWidget
                clientId={caps.googleClientId}
                configured={caps.googleConfigured}
                onCredential={handleGoogleSignInCredential}
                disabled={submitting}
                label="Continue with Google"
              />
            </div>

            <div className="sp-split-footer">
              Don&apos;t have an account?{' '}
              <button
                type="button"
                data-go="register"
                className="sp-split-link-btn"
                onClick={() => switchMode('signup')}
              >
                Sign Up
              </button>
            </div>

            <Link to="/admin/login" className="sp-split-admin-link">
              University / Staff Login →
            </Link>
          </div>
        </section>

        {/* ---------- SIGN UP PAGE (.pg.p2) ---------- */}
        <section className="pg p2" aria-label="Sign Up" aria-hidden={stageMode !== 'register'}>
          <div className="pg-inner">
            <div className="sp-split-brand-row">
              <Link to="/" className="sp-split-brand">
                {brandMarkSvg}
                <span>SkillsPath</span>
              </Link>
              <Link to="/" className="sp-split-home-link">
                ← Home
              </Link>
            </div>

            {savedResumableFlowId && !activeFlow && mode === 'signup' && (
              <div
                className="sp-auth-alert"
                style={{
                  background: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  color: '#1e40af',
                  marginBottom: '0.9rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.75rem',
                  flexWrap: 'wrap',
                }}
              >
                <span style={{ fontSize: '0.84rem' }}>You have an incomplete registration in progress.</span>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button type="button" className="sp-portal-btn sp-portal-btn-primary" style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }} onClick={handleResumeFlow}>
                    Resume
                  </button>
                  <button type="button" className="sp-portal-btn sp-portal-btn-ghost" style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem' }} onClick={clearFlow}>
                    Discard
                  </button>
                </div>
              </div>
            )}

            {mode === 'signup' && renderSharedBanners()}

            {!activeFlow ? (
              <>
                <h1 className="sp-split-title">Sign Up</h1>
                <p className="sp-split-subtitle">
                  Create your account to unlock courses, live mentorship, and certifications.
                </p>

                {!googleVerifiedInfo && (
                  <form className="sp-split-form" onSubmit={handleStartEmailSignup} noValidate>
                    <div className="sp-split-two-col">
                      <div className="sp-split-field">
                        <label htmlFor="reg-first-name" className="sp-split-label">
                          First Name
                        </label>
                        <div className="sp-split-input-wrap">
                          <span className="sp-split-input-icon" aria-hidden="true">
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                              <circle cx="12" cy="7" r="4" />
                            </svg>
                          </span>
                          <input
                            id="reg-first-name"
                            type="text"
                            required
                            aria-invalid={Boolean(fieldErrors.firstName)}
                            className={`sp-split-input${fieldErrors.firstName ? ' is-error' : ''}`}
                            value={regFirstName}
                            onChange={(e) => {
                              setRegFirstName(e.target.value);
                              clearFieldError('firstName', 'fullName');
                            }}
                            placeholder="Aarav"
                            autoComplete="given-name"
                          />
                        </div>
                        {fieldErrors.firstName && (
                          <div className="sp-field-error" role="alert">
                            {fieldErrors.firstName}
                          </div>
                        )}
                      </div>

                      <div className="sp-split-field">
                        <label htmlFor="reg-last-name" className="sp-split-label">
                          Last Name
                        </label>
                        <div className="sp-split-input-wrap">
                          <span className="sp-split-input-icon" aria-hidden="true">
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                              <circle cx="12" cy="7" r="4" />
                            </svg>
                          </span>
                          <input
                            id="reg-last-name"
                            type="text"
                            required
                            aria-invalid={Boolean(fieldErrors.lastName)}
                            className={`sp-split-input${fieldErrors.lastName ? ' is-error' : ''}`}
                            value={regLastName}
                            onChange={(e) => {
                              setRegLastName(e.target.value);
                              clearFieldError('lastName', 'fullName');
                            }}
                            placeholder="Kulkarni"
                            autoComplete="family-name"
                          />
                        </div>
                        {fieldErrors.lastName && (
                          <div className="sp-field-error" role="alert">
                            {fieldErrors.lastName}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="sp-split-field">
                      <label htmlFor="reg-email" className="sp-split-label">
                        Email Address
                      </label>
                      <div className="sp-split-input-wrap">
                        <span className="sp-split-input-icon" aria-hidden="true">
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="2" y="4" width="20" height="16" rx="3" />
                            <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                          </svg>
                        </span>
                        <input
                          id="reg-email"
                          type="email"
                          required
                          aria-invalid={Boolean(fieldErrors.email)}
                          className={`sp-split-input${fieldErrors.email ? ' is-error' : ''}`}
                          value={regEmail}
                          onChange={(e) => {
                            setRegEmail(e.target.value);
                            clearFieldError('email');
                          }}
                          placeholder="student@skillspath.com"
                          autoComplete="email"
                        />
                      </div>
                      {fieldErrors.email && (
                        <div className="sp-field-error" role="alert">
                          {fieldErrors.email}
                        </div>
                      )}
                    </div>

                    <div className="sp-split-two-col">
                      <PasswordField
                        id="reg-pass"
                        label="Password"
                        value={regPassword}
                        onChange={(e) => {
                          setRegPassword(e.target.value);
                          clearFieldError('password', 'confirmPassword');
                        }}
                        autoComplete="new-password"
                        errorText={fieldErrors.password}
                      />
                      <PasswordField
                        id="reg-pass2"
                        label="Confirm password"
                        value={regConfirm}
                        onChange={(e) => {
                          setRegConfirm(e.target.value);
                          clearFieldError('confirmPassword');
                        }}
                        autoComplete="new-password"
                        errorText={
                          fieldErrors.confirmPassword ||
                          (regConfirm && regPassword !== regConfirm ? 'Password and confirm password do not match.' : '')
                        }
                      />
                    </div>

                    <div style={{ display: 'grid', gap: '0.45rem' }}>
                      <label className="sp-split-check" htmlFor="reg-terms" style={{ alignItems: 'flex-start' }}>
                        <input
                          id="reg-terms"
                          type="checkbox"
                          checked={regTerms}
                          onChange={(e) => {
                            setRegTerms(e.target.checked);
                            clearFieldError('termsAccepted');
                          }}
                          style={{ marginTop: '2px' }}
                        />
                        <span>
                          I accept the <Link to="/terms">Terms of Use</Link>.
                        </span>
                      </label>
                      {fieldErrors.termsAccepted && (
                        <div className="sp-field-error" role="alert">
                          {fieldErrors.termsAccepted}
                        </div>
                      )}

                      <label className="sp-split-check" htmlFor="reg-privacy" style={{ alignItems: 'flex-start' }}>
                        <input
                          id="reg-privacy"
                          type="checkbox"
                          checked={regPrivacy}
                          onChange={(e) => {
                            setRegPrivacy(e.target.checked);
                            clearFieldError('privacyAccepted');
                          }}
                          style={{ marginTop: '2px' }}
                        />
                        <span>
                          I accept the <Link to="/privacy">Privacy Policy</Link>.
                        </span>
                      </label>
                      {fieldErrors.privacyAccepted && (
                        <div className="sp-field-error" role="alert">
                          {fieldErrors.privacyAccepted}
                        </div>
                      )}
                    </div>

                    <button type="submit" className="sp-split-submit sp-split-submit-full" disabled={submitting}>
                      {submitting ? 'Creating Account...' : 'Create Account →'}
                    </button>
                  </form>
                )}

                {googleVerifiedInfo && (
                  <form className="sp-split-form" onSubmit={handleCompleteGoogleSignupStep} noValidate style={{ marginTop: '0.9rem' }}>
                    <div className="sp-auth-alert sp-auth-alert-success">
                      Verified Google identity: <strong>{googleVerifiedInfo.fullName}</strong> ({googleVerifiedInfo.email})
                    </div>
                    <div style={{ display: 'grid', gap: '0.45rem' }}>
                      <label className="sp-split-check" htmlFor="google-terms" style={{ alignItems: 'flex-start' }}>
                        <input
                          id="google-terms"
                          type="checkbox"
                          checked={googleTerms}
                          onChange={(e) => {
                            setGoogleTerms(e.target.checked);
                            clearFieldError('termsAccepted');
                          }}
                          style={{ marginTop: '2px' }}
                        />
                        <span>
                          I accept the <Link to="/terms">Terms of Use</Link>.
                        </span>
                      </label>
                      {fieldErrors.termsAccepted && (
                        <div className="sp-field-error" role="alert">
                          {fieldErrors.termsAccepted}
                        </div>
                      )}

                      <label className="sp-split-check" htmlFor="google-privacy" style={{ alignItems: 'flex-start' }}>
                        <input
                          id="google-privacy"
                          type="checkbox"
                          checked={googlePrivacy}
                          onChange={(e) => {
                            setGooglePrivacy(e.target.checked);
                            clearFieldError('privacyAccepted');
                          }}
                          style={{ marginTop: '2px' }}
                        />
                        <span>
                          I accept the <Link to="/privacy">Privacy Policy</Link>.
                        </span>
                      </label>
                      {fieldErrors.privacyAccepted && (
                        <div className="sp-field-error" role="alert">
                          {fieldErrors.privacyAccepted}
                        </div>
                      )}
                    </div>
                    <button type="submit" className="sp-split-submit sp-split-submit-full" disabled={submitting}>
                      {submitting ? 'Creating Account...' : 'Complete Google Registration →'}
                    </button>
                  </form>
                )}

                {!googleVerifiedInfo && (
                  <>
                    <div className="sp-split-divider">
                      <span>or sign up with</span>
                    </div>

                    <div className="sp-split-google-box">
                      <GoogleSignInWidget
                        clientId={caps.googleClientId}
                        configured={caps.googleConfigured}
                        onCredential={handleGoogleSignupCredential}
                        disabled={submitting}
                        label="Continue with Google"
                      />
                    </div>
                  </>
                )}

                <div className="sp-split-footer">
                  Already have an account?{' '}
                  <button
                    type="button"
                    data-go="login"
                    className="sp-split-link-btn"
                    onClick={() => switchMode('signin')}
                  >
                    Sign In
                  </button>
                </div>
              </>
            ) : (
              /* ==================== ACTIVE MULTI-STEP VERIFICATION FLOW ==================== */
              <div style={{ display: 'grid', gap: '1.05rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0, color: '#0f172a' }}>
                    Verify your contacts
                  </h2>
                  <button type="button" className="sp-portal-btn sp-portal-btn-ghost" style={{ fontSize: '0.78rem', padding: '0.3rem 0.65rem' }} onClick={clearFlow}>
                    Start Over
                  </button>
                </div>

                {/* Verification progress bar */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
                  <div style={{ padding: '0.7rem', borderRadius: '0.7rem', border: '1px solid', borderColor: activeFlow.emailVerified ? '#86efac' : '#cbd5e1', background: activeFlow.emailVerified ? '#f0fdf4' : '#f8fafc' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b' }}>STEP 1 • EMAIL</div>
                    <div style={{ fontSize: '0.88rem', fontWeight: 700, color: activeFlow.emailVerified ? '#15803d' : '#0f172a' }}>
                      {activeFlow.emailVerified ? 'Verified ✓' : activeFlow.maskedEmail || 'Pending details'}
                    </div>
                  </div>
                  <div style={{ padding: '0.7rem', borderRadius: '0.7rem', border: '1px solid', borderColor: activeFlow.mobileVerified ? '#86efac' : '#cbd5e1', background: activeFlow.mobileVerified ? '#f0fdf4' : '#f8fafc' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b' }}>STEP 2 • MOBILE</div>
                    <div style={{ fontSize: '0.88rem', fontWeight: 700, color: activeFlow.mobileVerified ? '#15803d' : '#0f172a' }}>
                      {activeFlow.mobileVerified ? 'Verified ✓' : activeFlow.maskedPhone || 'Pending'}
                    </div>
                  </div>
                </div>

                {/* Mobile Signup: once mobile verified & profile not yet entered, show profile form */}
                {activeFlow.signupMethod === 'mobile' && activeFlow.mobileVerified && !activeFlow.email && (
                  <form className="sp-portal-form" onSubmit={handleCompleteMobileProfile} noValidate style={{ border: '1px solid #e2e8f0', borderRadius: '0.9rem', padding: '1rem' }}>
                    <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginTop: 0 }}>Complete your profile</h3>
                    <div className="sp-portal-field">
                      <label htmlFor="mob-prof-name">Full name</label>
                      <input
                        id="mob-prof-name"
                        type="text"
                        required
                        aria-invalid={Boolean(fieldErrors.fullName)}
                        style={fieldErrors.fullName ? { borderColor: '#dc2626', boxShadow: '0 0 0 3px rgba(220, 38, 38, 0.12)' } : undefined}
                        value={mobSignName}
                        onChange={(e) => {
                          setMobSignName(e.target.value);
                          clearFieldError('fullName');
                        }}
                      />
                      {fieldErrors.fullName && <div className="sp-field-error" role="alert">{fieldErrors.fullName}</div>}
                    </div>
                    <div className="sp-portal-field">
                      <label htmlFor="mob-prof-email">Email address</label>
                      <input
                        id="mob-prof-email"
                        type="email"
                        required
                        aria-invalid={Boolean(fieldErrors.email)}
                        style={fieldErrors.email ? { borderColor: '#dc2626', boxShadow: '0 0 0 3px rgba(220, 38, 38, 0.12)' } : undefined}
                        value={mobSignEmail}
                        onChange={(e) => {
                          setMobSignEmail(e.target.value);
                          clearFieldError('email');
                        }}
                      />
                      {fieldErrors.email && <div className="sp-field-error" role="alert">{fieldErrors.email}</div>}
                    </div>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.85rem', marginBottom: '0.75rem', cursor: 'pointer' }}>
                      <input type="checkbox" checked={mobSignPasswordless} onChange={(e) => setMobSignPasswordless(e.target.checked)} />
                      Use passwordless Mobile OTP access (no password required)
                    </label>
                    {!mobSignPasswordless && (
                      <>
                        <PasswordField
                          id="mob-prof-pw"
                          label="Create password"
                          value={mobSignPassword}
                          onChange={(e) => {
                            setMobSignPassword(e.target.value);
                            clearFieldError('password', 'confirmPassword');
                          }}
                          autoComplete="new-password"
                          showStrength
                          errorText={fieldErrors.password}
                        />
                        <PasswordField
                          id="mob-prof-pw2"
                          label="Confirm password"
                          value={mobSignConfirm}
                          onChange={(e) => {
                            setMobSignConfirm(e.target.value);
                            clearFieldError('confirmPassword');
                          }}
                          autoComplete="new-password"
                          errorText={
                            fieldErrors.confirmPassword ||
                            (mobSignConfirm && mobSignPassword !== mobSignConfirm ? 'Password and confirm password do not match.' : '')
                          }
                        />
                      </>
                    )}
                    <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', fontSize: '0.84rem', margin: '0.5rem 0 0.25rem', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={mobSignTerms}
                        onChange={(e) => {
                          setMobSignTerms(e.target.checked);
                          clearFieldError('termsAccepted');
                        }}
                      />
                      <span>
                        I accept the <Link to="/terms">Terms of Use</Link> and <Link to="/privacy">Privacy Policy</Link>.
                      </span>
                    </label>
                    {fieldErrors.termsAccepted && <div className="sp-field-error" role="alert" style={{ marginBottom: '0.75rem' }}>{fieldErrors.termsAccepted}</div>}
                    <button type="submit" className="sp-split-submit sp-split-submit-full" disabled={submitting}>
                      {submitting ? 'Saving...' : 'Save & Send Email Verification'}
                    </button>
                  </form>
                )}

                {/* Email Verification Card */}
                {activeFlow.email && !activeFlow.emailVerified && (
                  <div style={{ border: '1px solid #e2e8f0', borderRadius: '0.9rem', padding: '1rem', display: 'grid', gap: '0.75rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>Email Verification</div>
                        <div style={{ fontSize: '0.83rem', color: '#475569' }}>Code for {activeFlow.maskedEmail}</div>
                      </div>
                      <button type="button" className="sp-portal-btn sp-portal-btn-ghost" style={{ fontSize: '0.78rem', padding: '0.25rem 0.6rem' }} onClick={() => { setEditingEmail((v) => !v); setEditEmailValue(activeFlow.email || ''); }}>
                        {editingEmail ? 'Cancel' : 'Change Email'}
                      </button>
                    </div>
                    <DeliveryStatusBanner channelLabel="Email" delivery={emailDelivery} />
                    {emailDelivery?.sent && emailOtpExpiry > 0 && (
                      <div style={{ fontSize: '0.8rem', color: '#475569' }}>
                        Code expires in <strong>{formatCountdown(emailOtpExpiry)}</strong>.
                      </div>
                    )}
                    {emailDelivery?.sent && emailOtpExpiry === 0 && (
                      <div className="sp-auth-alert sp-auth-alert-warn" role="status">
                        Email OTP expired. Please request a new code.
                      </div>
                    )}
                    {emailVerifyError && (
                      <div className="sp-auth-alert sp-auth-alert-error" role="alert">
                        {emailVerifyError}
                      </div>
                    )}
                    {editingEmail ? (
                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <input type="email" value={editEmailValue} onChange={(e) => setEditEmailValue(e.target.value)} style={{ flex: 1, minWidth: '180px' }} />
                        <button type="button" className="sp-portal-btn sp-portal-btn-primary" onClick={() => handleChangePendingContact('email')} disabled={submitting}>
                          Update &amp; Resend
                        </button>
                      </div>
                    ) : (
                      <>
                        <OtpCodeInput
                          id="signup-email-otp"
                          value={emailOtpInput}
                          onChange={(v) => {
                            setEmailOtpInput(v);
                            setEmailVerifyError('');
                          }}
                          label="Email verification code"
                          errorText={emailVerifyError}
                        />
                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                          <button type="button" className="sp-split-submit" disabled={submitting || emailOtpInput.length < 6} onClick={() => handleVerifySignupCode('email', emailOtpInput)}>
                            {submitting && sendingChannel === '' ? 'Verifying...' : 'Verify Email'}
                          </button>
                          <button type="button" className="sp-portal-btn sp-portal-btn-ghost" disabled={submitting || emailCooldown > 0} onClick={() => handleResendSignupCode('email')}>
                            {sendingChannel === 'email'
                              ? 'Sending OTP...'
                              : emailCooldown > 0
                                ? `Resend in ${emailCooldown}s`
                                : 'Resend Code'}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {/* Mobile Verification Card */}
                {activeFlow.normalizedPhone && !activeFlow.mobileVerified && (
                  <div style={{ border: '1px solid #e2e8f0', borderRadius: '0.9rem', padding: '1rem', display: 'grid', gap: '0.75rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>Mobile OTP Verification</div>
                        <div style={{ fontSize: '0.83rem', color: '#475569' }}>OTP for {activeFlow.maskedPhone}</div>
                      </div>
                      <button type="button" className="sp-portal-btn sp-portal-btn-ghost" style={{ fontSize: '0.78rem', padding: '0.25rem 0.6rem' }} onClick={() => { setEditingPhone((v) => !v); setEditPhoneCc(activeFlow.countryCode || 'IN'); setEditPhoneValue(activeFlow.phone || ''); }}>
                        {editingPhone ? 'Cancel' : 'Change Mobile'}
                      </button>
                    </div>
                    <DeliveryStatusBanner channelLabel="SMS OTP" delivery={smsDelivery} />
                    {smsDelivery?.sent && smsOtpExpiry > 0 && (
                      <div style={{ fontSize: '0.8rem', color: '#475569' }}>
                        OTP expires in <strong>{formatCountdown(smsOtpExpiry)}</strong>.
                      </div>
                    )}
                    {smsDelivery?.sent && smsOtpExpiry === 0 && (
                      <div className="sp-auth-alert sp-auth-alert-warn" role="status">
                        Mobile OTP expired. Please request a new code.
                      </div>
                    )}
                    {smsVerifyError && (
                      <div className="sp-auth-alert sp-auth-alert-error" role="alert">
                        {smsVerifyError}
                      </div>
                    )}
                    {editingPhone ? (
                      <div style={{ display: 'grid', gap: '0.5rem' }}>
                        <CountryPhoneField idPrefix="edit-mob" countryCode={editPhoneCc} onCountryChange={setEditPhoneCc} phone={editPhoneValue} onPhoneChange={setEditPhoneValue} />
                        <button type="button" className="sp-portal-btn sp-portal-btn-primary" onClick={() => handleChangePendingContact('sms')} disabled={submitting}>
                          Update &amp; Resend OTP
                        </button>
                      </div>
                    ) : (
                      <>
                        <OtpCodeInput
                          id="signup-sms-otp"
                          value={smsOtpInput}
                          onChange={(v) => {
                            setSmsOtpInput(v);
                            setSmsVerifyError('');
                          }}
                          label="Mobile SMS OTP"
                          errorText={smsVerifyError}
                        />
                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                          <button type="button" className="sp-split-submit" disabled={submitting || smsOtpInput.length < 6} onClick={() => handleVerifySignupCode('sms', smsOtpInput)}>
                            {submitting && sendingChannel === '' ? 'Verifying...' : 'Verify Mobile OTP'}
                          </button>
                          <button type="button" className="sp-portal-btn sp-portal-btn-ghost" disabled={submitting || smsCooldown > 0} onClick={() => handleResendSignupCode('sms')}>
                            {sendingChannel === 'sms'
                              ? 'Sending OTP...'
                              : smsCooldown > 0
                                ? `Resend in ${smsCooldown}s`
                                : 'Resend OTP'}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </main>

      {/* ==================== RIGHT OVERLAY PANEL (.panel) ==================== */}
      <aside className="panel" aria-label="SkillsPath Learning Showcase">
        <svg className="panel-wave" viewBox="0 0 112 900" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0,0 L74,0 C22,220 110,410 42,660 C12,775 34,845 78,900 L0,900 Z" fill="#FFFFFF" />
        </svg>

        <div className="panel-content">
          <div className="panel-headings">
            <div className="tl" aria-hidden={stageMode !== 'login'}>
              <h2 className="panel-heading">Welcome Back!</h2>
              <p className="panel-sub">
                Accelerate your career with world-class online education and expert mentorship.
              </p>
            </div>
            <div className="tr" aria-hidden={stageMode !== 'register'}>
              <h2 className="panel-heading">Start Learning!</h2>
              <p className="panel-sub">
                Create your account to unlock courses, live mentorship, and certifications.
              </p>
            </div>
          </div>

          <div className="panel-visual">
            <img
              src="/images/auth-student-illustration.png"
              alt="Student studying at a laptop"
              className="panel-illustration-img"
            />
            <div className="panel-badge">
              <div className="panel-badge-text">Join over 1M+ learners worldwide</div>
              <div className="panel-badge-row">
                <div className="panel-badge-avatars">
                  <img src="/alumni/aisha.jpg" alt="" className="panel-badge-avatar" />
                  <img src="/alumni/daniel.jpg" alt="" className="panel-badge-avatar" />
                  <img src="/alumni/hannah.jpg" alt="" className="panel-badge-avatar" />
                  <img src="/alumni/priya.jpg" alt="" className="panel-badge-avatar" />
                </div>
                <div className="panel-badge-stars" aria-label="5 out of 5 stars">
                  <span>★</span>
                  <span>★</span>
                  <span>★</span>
                  <span>★</span>
                  <span>★</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </aside>
      </div>
    </div>
  );
}

export function LoginPage() {
  return <UnifiedAuthPage initialMode="signin" />;
}

export function RegisterPage() {
  return <UnifiedAuthPage initialMode="signup" />;
}

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [smtpConfigured, setSmtpConfigured] = useState(true);
  const [infoMsg, setInfoMsg] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleRequestCode = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setInfoMsg('');
    setFieldErrors({});
    if (!isValidEmailFormat(email)) {
      const msg = 'Please enter a valid email address.';
      setFieldErrors({ email: msg });
      setError(msg);
      return;
    }
    setSubmitting(true);
    try {
      const res = await requestPasswordResetApi(email);
      setSmtpConfigured(res?.smtpConfigured !== false);
      setInfoMsg(res?.message || 'If an eligible account exists for that email address, a password reset code has been issued.');
      setStep(2);
    } catch (err) {
      const norm = normalizeAuthError(err, 'Unable to request password reset right now.');
      setError(norm.topMessage);
      setFieldErrors(norm.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setFieldErrors({});
    const nextErrs = {};
    if (!code.trim()) nextErrs.code = 'Verification code is required.';
    const pwErr = validatePasswordRequirements(newPassword);
    if (pwErr) nextErrs.newPassword = pwErr;
    if (newPassword !== confirmPassword) {
      nextErrs.confirmPassword = 'Password and confirm password do not match.';
    }
    if (Object.keys(nextErrs).length > 0) {
      setFieldErrors(nextErrs);
      setError(Object.values(nextErrs)[0]);
      return;
    }
    setSubmitting(true);
    try {
      await confirmPasswordResetApi({ email, code, newPassword });
      setInfoMsg('Your password has been updated and previous sessions have been revoked. Redirecting to Sign In...');
      window.setTimeout(() => navigate('/login', { replace: true }), 1400);
    } catch (err) {
      const norm = normalizeAuthError(err, 'Unable to reset password. Check your verification code and try again.');
      setError(norm.topMessage);
      setFieldErrors(norm.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="sp-portal-page">
      <Header />
      <main style={{ maxWidth: '500px', margin: '0 auto', padding: '2.5rem 1rem 4rem' }}>
        <section className="sp-portal-card" style={{ padding: '2rem', borderRadius: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <BrandLogo />
            <span className="sp-portal-badge sp-badge-accent">ACCOUNT RECOVERY</span>
          </div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.35rem' }}>Reset your password</h1>
          <p style={{ fontSize: '0.9rem', color: '#475569', marginBottom: '1.25rem' }}>
            Enter your registered candidate email to receive a 15-minute recovery code. Staff and Super Admin recovery is handled through the Admin Portal CLI recovery workflow.
          </p>

          {error && <AuthAlert variant="error" message={error} />}
          {infoMsg && <AuthAlert variant="success" message={infoMsg} />}

          {step === 1 ? (
            <form className="sp-portal-form" onSubmit={handleRequestCode} noValidate>
              <div className="sp-portal-field">
                <label htmlFor="fp-email">Registered email address</label>
                <input
                  id="fp-email"
                  type="email"
                  required
                  aria-invalid={Boolean(fieldErrors.email)}
                  style={fieldErrors.email ? { borderColor: '#dc2626', boxShadow: '0 0 0 3px rgba(220, 38, 38, 0.12)' } : undefined}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError('');
                    setFieldErrors((p) => ({ ...p, email: '' }));
                  }}
                  placeholder="you@example.com"
                />
                {fieldErrors.email && <div className="sp-field-error" role="alert">{fieldErrors.email}</div>}
              </div>
              <button type="submit" className="sp-portal-btn sp-portal-btn-primary" style={{ width: '100%' }} disabled={submitting}>
                {submitting ? 'Sending...' : 'Send Reset Code'}
              </button>
            </form>
          ) : (
            <form className="sp-portal-form" onSubmit={handleResetPassword} noValidate>
              {!smtpConfigured && (
                <div className="sp-auth-alert sp-auth-alert-warn" style={{ marginBottom: '0.85rem', fontSize: '0.82rem' }}>
                  SMTP is not configured in <code>backend/.env</code>. For local development, generate a reset code via CLI:{' '}
                  <code>php backend/scripts/issue_local_reset_code.php {email}</code>
                </div>
              )}
              <div className="sp-portal-field">
                <label htmlFor="fp-code">Verification Code</label>
                <input
                  id="fp-code"
                  type="text"
                  required
                  aria-invalid={Boolean(fieldErrors.code)}
                  style={fieldErrors.code ? { borderColor: '#dc2626', boxShadow: '0 0 0 3px rgba(220, 38, 38, 0.12)' } : undefined}
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value);
                    setError('');
                    setFieldErrors((p) => ({ ...p, code: '' }));
                  }}
                  placeholder="SP-XXXXXX"
                />
                {fieldErrors.code && <div className="sp-field-error" role="alert">{fieldErrors.code}</div>}
              </div>
              <PasswordField
                id="fp-newpass"
                label="New password"
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  setError('');
                  setFieldErrors((p) => ({ ...p, newPassword: '', confirmPassword: '' }));
                }}
                autoComplete="new-password"
                showStrength
                errorText={fieldErrors.newPassword}
              />
              <PasswordField
                id="fp-confpass"
                label="Confirm new password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setError('');
                  setFieldErrors((p) => ({ ...p, confirmPassword: '' }));
                }}
                autoComplete="new-password"
                errorText={fieldErrors.confirmPassword}
              />
              <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                <button type="submit" className="sp-portal-btn sp-portal-btn-primary" style={{ flex: 1 }} disabled={submitting}>
                  {submitting ? 'Updating...' : 'Update Password'}
                </button>
                <button type="button" className="sp-portal-btn sp-portal-btn-ghost" onClick={() => setStep(1)}>
                  Request New Code
                </button>
              </div>
            </form>
          )}

          <div style={{ marginTop: '1.25rem', fontSize: '0.86rem' }}>
            <Link to="/login" style={{ color: '#4f2fd4', fontWeight: 600 }}>← Back to Sign In</Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

export function InstitutionInvitePage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') || '';
  const [invite, setInvite] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [delivery, setDelivery] = useState(null);
  const [otpCode, setOtpCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!token) {
      setError('Missing invitation token.');
      setLoading(false);
      return;
    }
    fetchInstitutionInviteApi(token)
      .then((res) => setInvite(res))
      .catch((err) => setError(err?.message || 'Invalid or expired invitation link.'))
      .finally(() => setLoading(false));
  }, [token]);

  const handleSendOtp = async () => {
    setError('');
    setSubmitting(true);
    try {
      const res = await institutionInviteActionApi({ action: 'send_mobile_otp', token });
      setOtpSent(true);
      setDelivery(res?.delivery || null);
      setSuccess('Mobile OTP initiated for your registered number.');
    } catch (err) {
      setError(err?.message || 'Unable to send mobile OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAccept = async (e) => {
    e.preventDefault();
    setError('');
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await institutionInviteActionApi({
        action: 'accept',
        token,
        otpCode,
        password,
        confirmPassword,
      });
      setSuccess('Institution Administrator account activated! Redirecting to Staff Login...');
      window.setTimeout(() => navigate('/admin/login', { replace: true }), 1500);
    } catch (err) {
      setError(err?.message || 'Unable to activate account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="sp-portal-page">
      <Header />
      <main style={{ maxWidth: '520px', margin: '0 auto', padding: '2.5rem 1rem 4rem' }}>
        <section className="sp-portal-card" style={{ padding: '2rem', borderRadius: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <BrandLogo />
            <span className="sp-portal-badge sp-badge-accent">INSTITUTION INVITE</span>
          </div>

          <h1 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: '0.5rem' }}>
            Activate Institution Admin Account
          </h1>

          {loading ? (
            <p>Validating invitation...</p>
          ) : error && !invite ? (
            <div className="sp-portal-error" role="alert">{error}</div>
          ) : (
            <form className="sp-portal-form" onSubmit={handleAccept}>
              <p style={{ fontSize: '0.9rem', color: '#475569', marginBottom: '1rem' }}>
                <strong>{invite?.universityName}</strong> &bull; {invite?.fullName} ({invite?.maskedEmail})
              </p>
              {error && <div className="sp-portal-error" role="alert" style={{ marginBottom: '0.85rem' }}>{error}</div>}
              {success && <div className="sp-portal-success" role="status" style={{ marginBottom: '0.85rem' }}>{success}</div>}
              {delivery && <DeliveryStatusBanner channelLabel="SMS OTP" delivery={delivery} />}

              {invite?.requiresMobileOtp && (
                <>
                  <div style={{ marginBottom: '1rem' }}>
                    <div style={{ fontSize: '0.85rem', color: '#475569', marginBottom: '0.5rem' }}>
                      Verify mobile number: <strong>{invite?.maskedPhone}</strong>
                    </div>
                    <button type="button" className="sp-portal-btn sp-portal-btn-ghost" onClick={handleSendOtp} disabled={submitting}>
                      {otpSent ? 'Resend Mobile OTP' : 'Send Mobile OTP'}
                    </button>
                  </div>

                  <div className="sp-portal-field">
                    <label htmlFor="inv-otp">Mobile Verification OTP</label>
                    <OtpCodeInput id="inv-otp" value={otpCode} onChange={setOtpCode} />
                  </div>
                </>
              )}

              <PasswordField id="inv-pw" label="Create password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" showStrength />
              <PasswordField id="inv-pw2" label="Confirm password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} autoComplete="new-password" />

              <button type="submit" className="sp-portal-btn sp-portal-btn-primary" style={{ width: '100%' }} disabled={submitting}>
                {submitting ? 'Activating...' : 'Verify & Activate Account'}
              </button>
            </form>
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
}
