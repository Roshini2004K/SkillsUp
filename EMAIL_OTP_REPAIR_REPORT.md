# SkillsPath – Email OTP Repair Report

> **Date:** 2026-12-19  
> **Scope:** Email OTP generation, SMTP delivery confirmation, verification, expiry, resend cooldown, rate limiting, and frontend states.

---

## 1. Code Issues Fixed

1. **MySQL Session Timezone Alignment (`backend/config/database.php`):**
   - Added `SET time_zone = '+00:00'` on the shared PDO connection so `created_at`, `expires_at`, `consumed_at`, and `UTC_TIMESTAMP()` operate in UTC consistently.
2. **Honest Delivery Confirmation & Cooldown Integrity (`backend/models/VerificationModel.php`):**
   - `VerificationModel::issueCode()` no longer returns `ok: true` or invalidates active codes when `Mailer::sendEmailVerificationCode()` fails or `SMTP_HOST` is not configured.
   - Undelivered records are marked `consumed_at = UTC_TIMESTAMP()` immediately so they can never be verified, and cooldown/resend-limit queries filter by `provider_status = 'sent'` so failed deliveries do not lock out the user.
   - Added explicit error codes: `PROVIDER_NOT_CONFIGURED` and `DELIVERY_FAILED`.
3. **Accurate HTTP Statuses on Resend & Contact Change (`backend/api/auth/signup.php`, `backend/api/auth/account.php`):**
   - `signup.php` (`resend_code`) and `account.php` (`request_contact_change`) now return `429` for cooldown/rate limits, `503` when SMTP is unconfigured, and `502` when SMTP delivery fails—never returning `200 OK` unless the SMTP server accepted the message.
4. **Frontend Email OTP States (`frontend/src/pages/auth/AuthPages.jsx`):**
   - Added live 10-minute OTP expiry countdown (`emailOtpExpiry`), explicit `"Email OTP expired. Please request a new code."` state, inline verification error banner (`emailVerifyError`), `"Sending OTP..."` loading indicator (`sendingChannel === 'email'`), and `"Sign in to existing account →"` prompt on `409` duplicate email errors.

---

## 2. External Provider Configuration Required

`backend/.env` currently has **no SMTP configuration**. Add the following variables to `backend/.env` for real email delivery:

```env
SMTP_HOST=smtp.your-provider.com
SMTP_PORT=587
SMTP_ENCRYPTION=tls
SMTP_USERNAME=your-smtp-username
SMTP_PASSWORD=your-smtp-password
SMTP_FROM_EMAIL=no-reply@your-domain.com
SMTP_FROM_NAME=SkillsPath Admissions
```

---

## 3. Tests Passed (Local PHP + MySQL + Local Test SMTP Sink)

- `capabilities.php` accurately reports `smtpConfigured: false` when `SMTP_HOST` is unset.
- `signup.php` (`start_email`) generates a 6-digit OTP, stores its SHA-256 hash in `contact_verifications`, and dispatches an email via `Mailer::sendSmtp()` to the local test SMTP server.
- Incorrect Email OTP is rejected with HTTP `422` (`CODE_MISMATCH`).
- Immediate resend is rejected with HTTP `429` (`COOLDOWN_ACTIVE`).
- Expired Email OTP (after expiry timestamp passes) is rejected with HTTP `422` (`CODE_EXPIRED`).
- Resend after the 60-second cooldown issues a new OTP (`200 OK`), and verifying the new OTP + mobile OTP activates the candidate account and sets HttpOnly session + CSRF cookies.
- Existing account email/password login rejects wrong passwords (`401`) and succeeds with the registered password (`200`).

---

## 4. Tests Blocked by Missing Credentials

- **Production/Staging External SMTP Delivery:** Blocked because `SMTP_HOST`, `SMTP_USERNAME`, and `SMTP_PASSWORD` are not configured in `backend/.env`. Real inbox delivery cannot be claimed until valid SMTP credentials are provided and tested.
