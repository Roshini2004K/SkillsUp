# SkillsPath – Authentication Security Report

> **Date:** 2026-12-19  
> **Scope:** Session management, CSRF protection, password/OTP hashing, role isolation, and account integrity.

---

## 1. Preserved Security Controls

- **Architecture:** Existing PHP REST API + MySQL PDO (`ATTR_EMULATE_PREPARES => false`, prepared statements throughout).
- **HttpOnly Session Cookies & Token Hashing (`backend/middleware/auth.php`):**
  - `issueAuthSession()` generates a 32-byte random token, revokes any prior presented session token (session fixation protection), stores only the `SHA-256` hash in `auth_tokens.token_hash`, and sets `skillsup_session` with `httponly => true` and `samesite => 'Lax'`.
- **CSRF Protection (`backend/middleware/auth.php`, `frontend/src/api/client.js`):**
  - State-changing cookie-authenticated requests (`POST`, `PUT`, `PATCH`, `DELETE`) require `X-CSRF-Token` matching the `SHA-256` hash in `auth_tokens.csrf_token_hash` via `hash_equals()`.
- **OTP & Password Security (`backend/models/VerificationModel.php`, `backend/models/UserModel.php`):**
  - OTPs are 6-digit `random_int()` values stored as `SHA-256` hashes in `contact_verifications`, never returned in API responses or logs, capped at `5` verification attempts and `5` resends per 15-minute window with a `60`-second cooldown.
  - Passwords use `password_hash(..., PASSWORD_DEFAULT)` and `password_verify()`.
- **Role Isolation:**
  - `admin`, `institution_admin`, and `advisor` accounts are strictly blocked from `login.php`, `mobile-login.php`, `google.php`, and `forgot-password.php`.
  - Candidate sessions receive `403 Forbidden` on `/api/admin/*` and `/api/institution/*` endpoints.
- **Existing Data Integrity:**
  - All 12 pre-existing user rows in `skillsup_db` (8 `student`, 1 `admin`, 2 `institution_admin`, 1 `advisor`) and all authentication history were preserved untouched.

---

## 2. Security Enhancements Applied in This Repair

1. **UTC Session Timezone Enforcement (`backend/config/database.php`):**
   - Enforced `SET time_zone = '+00:00'` on MySQL PDO connections so OTP expiry and cooldown checks cannot drift against local server timezones.
2. **No Fake OTPs or Silent Delivery Failures (`VerificationModel.php`, `mobile-login.php`, `signup.php`):**
   - Undelivered OTPs are immediately marked `consumed_at` and never accepted for verification.
   - `mobile-login.php` continues to return non-disclosing responses for non-existent/privileged numbers when SMS is configured, while refusing to simulate OTPs (`503`) when `SMS_PROVIDER=none`.
3. **Server-Signed Google Signup Token (`backend/helpers/google_oauth.php`):**
   - `createGoogleSignupToken()` binds verified Google `sub`, `email`, and `name` with a 15-minute expiry and HMAC-SHA256 signature so frontend-supplied Google profile data is never trusted without cryptographic server verification.
