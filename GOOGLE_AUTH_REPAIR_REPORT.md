# SkillsPath – Google Sign-In Repair Report

> **Date:** 2026-12-19  
> **Scope:** Google OAuth 2.0 Web Client ID configuration, backend ID token verification, duplicate/linking protection, signup completion token resilience, and frontend GSI widget error handling.

---

## 1. Code Issues Fixed

1. **Signup Completion Token Resilience (`backend/helpers/google_oauth.php`, `backend/api/auth/google.php`, `backend/api/auth/signup.php`):**
   - Added `createGoogleSignupToken()` and `verifyGoogleSignupToken()` using HMAC-SHA256 signed server-side tokens (`APP_ENCRYPTION_KEY` / `backend/config/.totp_key`) with a 15-minute TTL.
   - When `google.php` verifies a new candidate's Google ID token and returns `needsSignupCompletion: true`, it also returns `googleSignupToken`. `signup.php` (`start_google`) accepts `googleSignupToken` (or a fresh `credential`) so the candidate does not fail if the original Google ID token expires while entering their mobile number.
2. **Backend Diagnostics (`backend/helpers/google_oauth.php`):**
   - `verifyGoogleIdToken()` continues to verify `aud`, `iss` (`accounts.google.com` / `https://accounts.google.com`), `exp`, `sub`, and `email_verified` via Google's `tokeninfo` endpoint over TLS (`CURLOPT_SSL_VERIFYPEER => true`), and now logs HTTP/cURL failures to the server error log without exposing tokens.
3. **Frontend Google Identity Services Widget (`frontend/src/pages/auth/AuthPages.jsx`):**
   - Fixed `loadGoogleIdentityScript()` so previously failed or already-loaded `<script data-sp-gsi="true">` elements do not leave the widget stuck indefinitely on `"Loading Google Sign-In..."`.
   - Added `gsiError` handling when GSI fails to load or initialize for an unauthorized origin, and made the button width responsive (`Math.min(360, ...)`).
   - Wired `googleSignupToken` into `handleCompleteGoogleSignupStep`.

---

## 2. External Provider Configuration Required

`GOOGLE_CLIENT_ID` is currently empty in `backend/.env` (and `VITE_GOOGLE_CLIENT_ID` is empty in `frontend/.env.example`). The project owner must:

1. Create or open an OAuth 2.0 **Web application** Client ID in **Google Cloud Console** (`APIs & Services` → `Credentials`).
2. Add **Authorized JavaScript origins** (must match every frontend origin exactly):
   - Local development: `http://localhost:5173`, `http://127.0.0.1:5173`
   - Staging/Production: `https://your-staging-domain.com`, `https://your-production-domain.com`
3. Set the public Client ID in `backend/.env`:
   ```env
   GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
   ```
   (Optionally also set `VITE_GOOGLE_CLIENT_ID` in `frontend/.env.local`; the frontend also reads `googleClientId` dynamically from `/api/auth/capabilities.php`.)

---

## 3. Tests Passed

- `capabilities.php` accurately reports `googleConfigured: false` when `GOOGLE_CLIENT_ID` is unset.
- `google.php` returns `503 GOOGLE_NOT_CONFIGURED` when `GOOGLE_CLIENT_ID` is unset.
- PHP CLI verification of `createGoogleSignupToken()` and `verifyGoogleSignupToken()` confirmed valid token verification, expired token rejection, and tampered signature rejection.

---

## 4. Tests Blocked by Missing Credentials

- **Live Google Sign-In / Sign-Up Flow (New Google Account, Existing Linked Google Account, Duplicate Email Link-Required Flow, Live Invalid/Expired Google ID Token via `tokeninfo`):** Blocked because `GOOGLE_CLIENT_ID` and a live Google-issued ID token are not configured in this environment.
