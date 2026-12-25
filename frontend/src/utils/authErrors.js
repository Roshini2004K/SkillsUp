/**
 * Centralized authentication error normalization & validation helpers.
 * Maps HTTP 400, 401, 403, 409, 422, 429 and 5xx responses into
 * user-friendly top alerts + field-level errors without exposing raw server details.
 */

const INTERNAL_LEAK_PATTERNS = [
  /SQLSTATE/i,
  /PDOException/i,
  /Fatal error/i,
  /Uncaught/i,
  /Stack trace:/i,
  /Syntax error or access violation/i,
  /mysql_/i,
  /\bin C:\\/i,
  /\bin \/var\/www/i,
];

function sanitizeServerMessage(msg) {
  if (typeof msg !== 'string') return '';
  const trimmed = msg.trim();
  if (!trimmed) return '';
  if (INTERNAL_LEAK_PATTERNS.some((re) => re.test(trimmed))) {
    return '';
  }
  return trimmed;
}

export function isValidEmailFormat(email = '') {
  const clean = String(email).trim();
  return clean.length > 0 && clean.length <= 191 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean);
}

export function isValidPhoneDigits(phone = '') {
  const digits = String(phone).replace(/\D+/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

export function validatePasswordRequirements(password = '') {
  const pw = String(password);
  if (pw.length < 8 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw)) {
    return 'Password does not meet the security requirements.';
  }
  return '';
}

/**
 * Normalizes any auth API or client error into `{ topMessage, fieldErrors, status, code, reason, isConflict }`.
 */
export function normalizeAuthError(err, fallbackMessage = 'Unable to complete authentication. Please try again.') {
  const status = Number(err?.status || err?.response?.status || 0);
  const rawErrors = err?.errors && typeof err.errors === 'object' ? err.errors : {};
  const errorCode = String(rawErrors.code || err?.code || '').trim();
  const reason = String(rawErrors.reason || '').trim();
  const rawMessage = sanitizeServerMessage(err?.message || '');

  const fieldErrors = {};

  // Copy safe field-level messages from backend `errors`
  const fieldKeys = [
    'firstName',
    'lastName',
    'fullName',
    'email',
    'phone',
    'password',
    'confirmPassword',
    'termsAccepted',
    'privacyAccepted',
    'code',
    'otpCode',
    'newPassword',
    'emailOtp',
    'smsOtp',
    'totpCode',
    'officialEmail',
    'name',
  ];

  for (const key of fieldKeys) {
    const val = sanitizeServerMessage(rawErrors[key]);
    if (val) {
      fieldErrors[key] = val;
    }
  }

  // Map `credentials` error on login to email/password highlight
  if (rawErrors.credentials && !fieldErrors.email && !fieldErrors.password) {
    fieldErrors.password = sanitizeServerMessage(rawErrors.credentials) || 'Invalid email or password.';
  }

  // Determine clear top alert message by HTTP status & error code
  let topMessage = rawMessage;

  if (err?.isNetworkError || status === 0) {
    topMessage = 'Unable to reach the authentication server. Please check your connection and try again.';
  } else if (status >= 500) {
    topMessage = rawMessage || 'Something went wrong on our server. Please try again in a moment.';
  } else if (status === 429) {
    topMessage = rawMessage || 'Too many attempts. Please wait a few minutes and try again.';
  } else if (status === 409) {
    if (errorCode === 'DUPLICATE_EMAIL' || fieldErrors.email) {
      topMessage = 'Email already exists. Please log in or use another email.';
      fieldErrors.email = fieldErrors.email || topMessage;
    } else if (errorCode === 'DUPLICATE_PHONE' || fieldErrors.phone) {
      topMessage = 'Mobile number is already registered.';
      fieldErrors.phone = fieldErrors.phone || topMessage;
    } else if (errorCode === 'GOOGLE_LINK_REQUIRED') {
      topMessage =
        rawMessage ||
        'An account with this email already exists and is not linked to Google. Sign in with your password or mobile OTP, then link Google in Account Security.';
    } else {
      topMessage = rawMessage || 'An account with these details already exists.';
    }
  } else if (status === 401) {
    if (reason === 'CODE_EXPIRED') {
      topMessage = 'OTP has expired. Request a new OTP.';
    } else if (reason === 'CODE_MISMATCH') {
      topMessage = rawMessage || 'OTP is incorrect. Please try again.';
    } else if (rawErrors.google) {
      topMessage = rawMessage || 'Google authentication failed. Please try again.';
    } else {
      topMessage = rawMessage || 'Invalid email or password.';
    }
  } else if (status === 403) {
    topMessage = rawMessage || 'Your account is not verified yet.';
  } else if (status === 422) {
    if (reason === 'CODE_EXPIRED') {
      topMessage = 'OTP has expired. Request a new OTP.';
    } else if (reason === 'CODE_MISMATCH') {
      topMessage = rawMessage || 'OTP is incorrect. Please try again.';
    } else if (!topMessage) {
      const firstFieldMsg = Object.values(fieldErrors)[0];
      topMessage = firstFieldMsg || 'Please check the highlighted fields and try again.';
    }
  } else if (status === 400) {
    topMessage = rawMessage || 'The request could not be processed. Please check your input and try again.';
  }

  if (!topMessage) {
    topMessage = fallbackMessage;
  }

  return {
    topMessage,
    fieldErrors,
    status,
    code: errorCode,
    reason,
    isConflict: status === 409 || errorCode === 'DUPLICATE_EMAIL' || errorCode === 'DUPLICATE_PHONE',
  };
}
