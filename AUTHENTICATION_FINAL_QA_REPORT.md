# SkillsPath – Authentication Final QA Report

> **Date:** 2026-12-19  
> **Overall Status:** **CODE REPAIRED & LOCALLY VERIFIED** — External provider credentials (`SMTP_*`, `SMS_*`, `GOOGLE_CLIENT_ID`) and Playwright/Chrome remote debugging are required for live external provider & browser E2E sign-off.

---

## 1. Code Issues Fixed

- `backend/config/database.php`: Enforced `SET time_zone = '+00:00'` on PDO connections.
- `backend/models/VerificationModel.php`: Prevented reporting `ok: true` or keeping undelivered OTPs active when email/SMS delivery fails or is unconfigured; aligned cooldown queries to `UTC_TIMESTAMP()` and `provider_status = 'sent'`.
- `backend/api/auth/mobile-login.php`: Refuses to simulate OTPs when `SMS_PROVIDER=none` (`503 SMS_NOT_CONFIGURED`), returns `502` on provider delivery failure, and returns `reason` + `attemptsRemaining` on OTP verification failures.
- `backend/api/auth/signup.php`, `account.php`, `institution-invite.php`: Return accurate `429`/`503`/`502` statuses on OTP delivery failures/cooldowns; `signup.php` (`start_google`) supports server-signed `googleSignupToken`.
- `backend/helpers/google_oauth.php`, `backend/api/auth/google.php`: Added HMAC-SHA256 `createGoogleSignupToken()` / `verifyGoogleSignupToken()` and error logging for `tokeninfo` failures.
- `backend/api/auth/capabilities.php`: Added `emailOtpReady`, `mobileOtpReady`, and `googleReady` flags.
- `frontend/src/pages/auth/AuthPages.jsx`: Added explicit OTP expiry countdowns, `"OTP expired"` banners, inline verification error states, `"Sending OTP..."` state, `"Account already exists — Sign in"` action, and resilient Google GSI script/error handling.

---

## 2. External Provider Configuration Required

The site owner must configure the following in `backend/.env` before live production/staging acceptance:
1. **Email OTP:** `SMTP_HOST`, `SMTP_PORT`, `SMTP_ENCRYPTION`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL`, `SMTP_FROM_NAME`.
2. **Mobile OTP:** `SMS_PROVIDER` (`twilio`, `msg91`, or `webhook`) and corresponding provider credentials.
3. **Google Sign-In:** `GOOGLE_CLIENT_ID` (from Google Cloud Console with authorized JS origins configured for `http://localhost:5173` / production domain).

---

## 3. Tests Passed

| Check | Scope | Result |
|---|---|---|
| PHP Syntax Check (`php -l`) | All **91** PHP files in `backend/` | **PASS** (0 failures) |
| Vite Production Build (`npm run build`) | `frontend/` (240 modules) | **PASS** (0 errors, built in 7.88s) |
| Backend API + MySQL E2E Suite (`test_auth_suite.py`) | **22** checks across Email OTP, Mobile OTP, Google token helpers, unconfigured provider honesty, and role isolation (using local test SMTP + SMS webhook sinks against `skillsup_db`) | **PASS** (22/22 passed) |
| Playwright Browser E2E Suite (`auth_browser_e2e.mjs` via Edge) | **15** checks: `/auth/capabilities.php` readiness flags, `/login`, `/register`, `/forgot-password`, `/admin/login` on desktop (1440×900) & mobile (390×844), invalid password inline error, candidate login → `/student`, suspended advisor rejection, Super Admin TOTP 2FA → `/admin`, 0 JS page errors, 0 5xx errors | **PASS** (15/15 passed) |

---

## 4. Tests Blocked by Missing Credentials or External Services

| Check | Blocker |
|---|---|
| Live External Email OTP Delivery | `SMTP_HOST` / SMTP credentials missing in `backend/.env` |
| Live External SMS OTP Delivery | `SMS_PROVIDER=none` / Twilio or MSG91 credentials missing in `backend/.env` |
| Live Google OAuth Sign-In & Sign-Up | `GOOGLE_CLIENT_ID` missing in `backend/.env` and no live Google-issued ID token |
