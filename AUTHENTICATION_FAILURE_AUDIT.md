# SkillsPath – Authentication Failure Audit

> **Audit Date:** 2026-12-19  
> **Scope:** Registration (`/register`), Sign-In (`/login`), Email OTP, Mobile OTP, Google OAuth, Session/CSRF/DB logic, and Environment Configuration.

---

## 1. Executive Summary

All three candidate authentication channels (**Email OTP**, **Mobile OTP**, and **Google Sign-In**) are currently non-functional in this environment due to a combination of **missing external provider configuration** in `backend/.env` and **several backend/frontend code defects** in delivery error handling, MySQL session timezone consistency, Google Sign-In/Sign-Up resilience, and UI state feedback.

---

## 2. Exact Root Causes by Authentication Method

### A. Email OTP (Registration & Verification)
1. **Missing SMTP Configuration in `backend/.env`:**
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_ENCRYPTION`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL`, and `SMTP_FROM_NAME` are absent from `backend/.env` (only present in `backend/.env.example`).
   - `Mailer::isConfigured()` (`backend/helpers/mailer.php`) returns `false` when `SMTP_HOST` is empty, causing `Mailer::sendEmailVerificationCode()` to return `['sent' => false, 'configured' => false, 'reason' => 'SMTP_HOST is not configured.']`.
2. **Code Defect — Silent/Misleading Success on Failed Delivery (`backend/models/VerificationModel.php` & `backend/api/auth/signup.php`):**
   - `VerificationModel::issueCode()` invalidates prior unconsumed OTPs, inserts a new OTP record, and returns `'ok' => true` even when `Mailer::sendEmailVerificationCode()` fails or is not configured (`sent: false`).
   - `signup.php` (`action: 'resend_code'`) only checks `if (empty($delivery['ok']))`, so it returns **HTTP 200 `"Verification code resent."`** even when email delivery failed or SMTP is unconfigured—and consumes one of the 5 resend slots / triggers the 60s cooldown.
   - `signup.php` (`action: 'start_email'` and `'change_contact'`) similarly returns HTTP 201/200 without surfacing a delivery failure status when SMTP fails.
3. **Code Defect — MySQL Session Timezone vs UTC Mixing (`backend/config/database.php` & `backend/models/VerificationModel.php`):**
   - MySQL `@@session.time_zone` is `SYSTEM` (`+05:30`), while `VerificationModel` writes `expires_at` using PHP `gmdate()` (UTC) and `consumed_at` using `UTC_TIMESTAMP()`, but queries `created_at` using `CURRENT_TIMESTAMP` (local `+05:30`). Enforcing `SET time_zone = '+00:00'` on the PDO connection eliminates any timezone drift across all auth tables.

---

### B. Mobile OTP (Registration & Passwordless Sign-In)
1. **Missing SMS Provider Configuration in `backend/.env`:**
   - `SMS_PROVIDER` (and provider credentials for `twilio`, `msg91`, or `webhook`) are missing from `backend/.env`.
   - `SmsProvider::isConfigured()` (`backend/helpers/sms.php`) returns `false` (provider defaults to `'none'`), causing `SmsProvider::sendOtp()` to return `status: 'not_configured'`.
2. **Code Defect — `mobile-login.php` Reports Success & Enters OTP Screen When SMS Is Unconfigured or Fails:**
   - `backend/api/auth/mobile-login.php` (`action: 'send_otp'`) calls `VerificationModel::issueCode()`, which returns `'ok' => true` even when `$smsResult['sent'] === false`.
   - The endpoint returns HTTP 200, and `AuthPages.jsx` transitions to `mobLoginOtpSent = true` and starts a 60-second resend countdown even when SMS delivery failed or the SMS provider is not configured.
   - In `signup.php` (`action: 'resend_code'`), SMS resend also returns HTTP 200 `"Verification code resent."` when `sent === false`.
3. **Code Defect — Country Code & Expiry UX:**
   - `AuthPages.jsx` hides the expiry timer when `mobLoginExpiry` reaches `0` instead of clearly transitioning to an **OTP expired** state prompting the user to resend.

---

### C. Google Sign-In & Sign-Up
1. **Missing Google OAuth Client ID:**
   - `GOOGLE_CLIENT_ID=` is blank in `backend/.env`, and `frontend/.env.local` has no `VITE_GOOGLE_CLIENT_ID`.
   - `backend/api/auth/capabilities.php` returns `googleConfigured: false`, `googleClientId: null`.
   - `backend/api/auth/google.php` and `backend/api/auth/signup.php` (`start_google`) immediately return **HTTP 503 (`GOOGLE_NOT_CONFIGURED`)**.
2. **Code Defect — Google Identity Services (GSI) Script Loader & Widget Resilience (`frontend/src/pages/auth/AuthPages.jsx`):**
   - `loadGoogleIdentityScript()` attaches listeners to an existing `<script data-sp-gsi="true">` tag without checking if it already failed or loaded, which can leave the widget stuck indefinitely on `"Loading Google Sign-In..."` if the script failed to load or was blocked.
   - `gsi.renderButton(..., { width: 360 })` uses a fixed 360px width that can overflow narrow mobile viewports.
3. **Code Defect — Token Expiry Between `google.php` and `signup.php` (`start_google`):**
   - For new Google users, `AuthPages.jsx` verifies the Google ID token via `/api/auth/google.php`, then collects the user's mobile number and terms acceptance, and re-submits the **same** raw `credential` to `/api/auth/signup.php` (`start_google`). If the user takes several minutes to complete the form or if the token is near expiry, re-verifying the same ID token against Google's `tokeninfo` endpoint can fail with an expired-token error.
   - Note: `backend/helpers/google_oauth.php` properly verifies `aud`, `iss`, `exp`, `sub`, and `email_verified` via `https://oauth2.googleapis.com/tokeninfo` over TLS (`CURLOPT_SSL_VERIFYPEER => true`), and PHP 8.2.12 has `curl.cainfo` configured (`C:\xampp\apache\bin\curl-ca-bundle.crt`).

---

## 3. Architecture & Security Baseline (Verified Intact)

| Component | Status | Notes |
|---|---|---|
| PHP REST API + MySQL PDO | Intact | Prepared statements with `ATTR_EMULATE_PREPARES => false` |
| HttpOnly Session Cookies | Intact | `skillsup_session` HttpOnly + `SameSite=Lax`, SHA-256 hashed in `auth_tokens` |
| CSRF Protection | Intact | `skillsup_csrf` cookie + `X-CSRF-Token` header verified via `hash_equals` on writes |
| Role Isolation | Intact | `admin` / `institution_admin` / `advisor` blocked from public `login.php`, `mobile-login.php`, `google.php`, and `forgot-password.php` |
| Password Hashing | Intact | `password_hash(..., PASSWORD_DEFAULT)` and `password_verify()` |
| Existing User Accounts | Intact | 12 existing users in `skillsup_db` (8 student, 1 admin, 2 institution_admin, 1 advisor) preserved untouched |
