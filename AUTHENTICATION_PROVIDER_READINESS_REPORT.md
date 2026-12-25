# SkillsPath – Authentication Provider Readiness Report

> **Date:** 2026-12-19  
> **Source Inspected:** `backend/.env`, `backend/.env.example`, `GET /api/auth/capabilities.php`  
> *(No secret values are displayed in this report.)*

---

## 1. Provider Configuration Matrix

| Service | Required Variables | Current Status in `backend/.env` | Readiness Classification |
|---|---|---|---|
| **Email (SMTP)** | `SMTP_HOST`, `SMTP_PORT`, `SMTP_ENCRYPTION`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL`, `SMTP_FROM_NAME` | **Unset / Missing** | **Not configured** (Locally verified via test SMTP sink; live inbox delivery **BLOCKED**) |
| **SMS (Twilio / MSG91 / Webhook)** | `SMS_PROVIDER` + provider-specific credentials (`SMS_TWILIO_*`, `SMS_MSG91_*`, or `SMS_WEBHOOK_*`) | **Unset / Defaults to `none`** | **Not configured** (Locally verified via test SMS webhook; live carrier SMS **BLOCKED**) |
| **Google OAuth 2.0** | `GOOGLE_CLIENT_ID` + Google Cloud Authorized JavaScript Origins | **`GOOGLE_CLIENT_ID=` (Empty)** | **Not configured** (HMAC signup token verified; live Google ID token flow **BLOCKED**) |

---

## 2. Owner Action Required Before Live Production Acceptance

1. **Email OTP:** Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_ENCRYPTION`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL`, and `SMTP_FROM_NAME` in `backend/.env`.
2. **Mobile OTP:** Set `SMS_PROVIDER` (`twilio`, `msg91`, or `webhook`) and its corresponding credentials in `backend/.env`.
3. **Google Sign-In:** Set `GOOGLE_CLIENT_ID` in `backend/.env` and register authorized JavaScript origins (`http://localhost:5173` for dev, plus staging/production HTTPS origins) in Google Cloud Console.
4. **Re-verify:** After populating `backend/.env`, confirm `GET /api/auth/capabilities.php` returns `emailOtpReady: true`, `mobileOtpReady: true`, and `googleReady: true`, then complete one live registration/login test per channel.
