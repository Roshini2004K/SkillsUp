# SkillsPath – Security Configuration Guide

---

## 1. Transport, Cookies & Sessions (`backend/middleware/auth.php`)

- **HTTPS Enforcement:** Staging and production must terminate TLS 1.2/1.3 at the reverse proxy and redirect HTTP to HTTPS.
- **Session Cookie (`skillsup_session`):**
  - `httponly = true` (inaccessible to `document.cookie`)
  - `samesite = 'Lax'`
  - `secure = true` when `SESSION_COOKIE_SECURE=true` (mandatory in staging/production)
  - Opaque random token hashed with SHA-256 in `auth_tokens`; rotated on login (`issueAuthSession()`).
  - Idle timeout (`ADMIN_IDLE_TTL_SECONDS`, default `1800`s in staging/prod) and absolute TTL (`ADMIN_SESSION_TTL_SECONDS`, `28800`s) enforced for staff sessions.
- **Account Status Enforcement:** `resolveAuthSessionContext()` rejects any user whose `users.status !== 'active'` (including suspended accounts) and any token with `revoked_at IS NOT NULL`.

---

## 2. CSRF & CORS (`backend/config/cors.php`, `backend/middleware/auth.php`)

- **CSRF Protection:** `skillsup_csrf` cookie paired with `X-CSRF-Token` header (`hash_equals()` verification) on all state-changing `POST`/`PUT`/`PATCH`/`DELETE` requests.
- **CORS Allowlist:** `CORS_ALLOWED_ORIGINS` must list only exact HTTPS frontend origin(s), with `Access-Control-Allow-Credentials: true`. Never use `*` wildcard origins.
- **Security Headers:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`.

---

## 3. Role-Based Access Control & Isolation

- **Active Roles:** `student`, `institution_admin`, `admin` (including `is_super_admin`).
- **Legacy `advisor` Role:** Removed from all backend and frontend route/API allowances; existing `user_id = 21` is `suspended` with all tokens revoked.
- **Staff 2FA:** Both `admin` and `institution_admin` require TOTP 2FA (`totp_enabled = 1` and `mfa_verified = 1`) via `/admin/login`.
- **Institution Isolation:** `institution_admin` queries and recommendations are strictly scoped to `institution_users.university_id`; Super Admin actions (`approve`, `reject`, `verify_payment`, `refund_payment`, `universities`, `offerings`) return `403` to Institution Admins.

---

## 4. Storage, Error Handling & Secrets (`backend/config/env.php`, `.htaccess`)

- **Error Suppression:** `backend/config/env.php` enforces `display_errors = 0`, `display_startup_errors = 0`, and `log_errors = 1` whenever `APP_ENV` is `staging` or `production`.
- **Protected Directories:** `backend/.htaccess` and `backend/storage/documents/.htaccess` deny direct HTTP access to `.env*`, `config/`, `helpers/`, `middleware/`, `models/`, `migrations/`, `scripts/`, and `storage/`. Uploaded documents are served only after ownership/role authorization in `backend/api/documents.php`.
- **Database Least Privilege:** Application user (`skillspath_app` / `skillspath_staging`) must hold only `SELECT, INSERT, UPDATE, DELETE` on the application schema (never `SUPER` or `GRANT OPTION`).
- **TOTP Encryption:** `APP_ENCRYPTION_KEY` (32+ bytes) encrypts `users.totp_secret_enc` using AES-256-GCM.
