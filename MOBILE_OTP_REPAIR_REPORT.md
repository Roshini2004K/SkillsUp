# SkillsPath – Mobile OTP Repair Report

> **Date:** 2026-12-19  
> **Scope:** Mobile OTP generation, SMS provider integration, E.164 country-code validation, resend cooldown, expiry, rate limiting, and frontend states.

---

## 1. Code Issues Fixed

1. **Refusal to Simulate SMS Delivery (`backend/api/auth/mobile-login.php`, `backend/models/VerificationModel.php`):**
   - `mobile-login.php` (`action: 'send_otp'`) now checks `SmsProvider::isConfigured()` up front and returns **HTTP 503 (`SMS_NOT_CONFIGURED`)** when no SMS provider is configured, instead of returning `200 OK` and transitioning the UI into an OTP entry screen.
   - `VerificationModel::issueCode()` returns `ok: false` (`PROVIDER_NOT_CONFIGURED` or `DELIVERY_FAILED`) whenever `SmsProvider::sendOtp()` fails, and never exposes raw OTPs in API responses or logs.
   - `mobile-login.php` (`verify_otp`) now includes `reason` (`CODE_MISMATCH`, `CODE_EXPIRED`, `MAX_ATTEMPTS`) and `attemptsRemaining` in error responses for accurate UI handling.
2. **Resend & Invitation Endpoints (`backend/api/auth/signup.php`, `backend/api/auth/account.php`, `backend/api/auth/institution-invite.php`):**
   - All SMS OTP resend/request endpoints return `429` (cooldown/rate limit), `503` (provider not configured), or `502` (provider delivery failed).
3. **Frontend Mobile OTP States (`frontend/src/pages/auth/AuthPages.jsx`):**
   - Added explicit `"This OTP has expired. Please request a new verification code."` banner and disabled verify submission when `mobLoginExpiry === 0` or `smsOtpExpiry === 0`.
   - Added inline verification error banners (`mobLoginVerifyError`, `smsVerifyError`) and `"Sending OTP..."` state on resend.

---

## 2. External Provider Configuration Required

`backend/.env` currently defaults `SMS_PROVIDER` to `none`. Configure one supported provider in `backend/.env`:

- **Twilio:**
  ```env
  SMS_PROVIDER=twilio
  SMS_TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
  SMS_TWILIO_AUTH_TOKEN=your-twilio-auth-token
  SMS_TWILIO_FROM=+1xxxxxxxxxx
  ```
- **MSG91 (India):**
  ```env
  SMS_PROVIDER=msg91
  SMS_MSG91_AUTH_KEY=your-msg91-auth-key
  SMS_MSG91_TEMPLATE_ID=your-dlt-template-id
  SMS_MSG91_SENDER_ID=SKPATH
  ```
- **Custom SMS Webhook:**
  ```env
  SMS_PROVIDER=webhook
  SMS_WEBHOOK_URL=https://your-sms-gateway.example.com/send
  SMS_WEBHOOK_AUTH_HEADER=Bearer your-secret
  ```

---

## 3. Tests Passed (Local PHP + MySQL + Local Test SMS Webhook)

- `mobile-login.php` returns `503 SMS_NOT_CONFIGURED` when `SMS_PROVIDER=none`.
- `signup.php` (`start_mobile`) validates country code + E.164 normalization (`+91...`), dispatches a 6-digit OTP via `SmsProvider::sendViaWebhook()`, verifies the OTP, completes profile (`complete_mobile_profile`), and activates the account after email verification.
- `mobile-login.php` (`send_otp`) dispatches a real 6-digit OTP for an active candidate account.
- Incorrect Mobile OTP is rejected (`401 CODE_MISMATCH`), immediate resend is blocked (`429 COOLDOWN_ACTIVE`), expired Mobile OTP is rejected (`401 CODE_EXPIRED`), and resend after cooldown + verification succeeds (`200 OK` with HttpOnly session cookie).

---

## 4. Tests Blocked by Missing Credentials

- **Live Carrier SMS Delivery (Twilio / MSG91):** Blocked because `SMS_PROVIDER` is not configured with live Twilio or MSG91 credentials in `backend/.env`. Real carrier SMS delivery cannot be claimed until live provider credentials are configured and tested.
