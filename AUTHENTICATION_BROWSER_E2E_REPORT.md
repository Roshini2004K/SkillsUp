# SkillsPath – Authentication Browser E2E Report

> **Date:** 2026-12-19  
> **Runner:** `@playwright/test` (`channel: 'chrome'`, headless)  
> **Test File:** `frontend/tests/auth.spec.js`  
> **Viewports Tested:** Desktop (`1440 × 900`) and Mobile (`390 × 844`)

---

## 1. Execution Summary

- **Total Tests Executed:** 6 (3 test scenarios × 2 viewports)
- **Passed:** 6 / 6 (27.0s)
- **Failed:** 0
- **Console / Page Errors:** 0 uncaught `pageerror` exceptions

*(Note: OTP delivery during browser E2E tests used a local test SMTP sink and local test SMS webhook connected to the real PHP backend and MySQL `skillsup_db` database.)*

---

## 2. Scenario Matrix

| # | Requirement / Test Scenario | Desktop (1440×900) | Mobile (390×844) | Notes |
|---|---|---|---|---|
| 1 | Login & Registration navigation (`/login` ↔ `/register`), method tabs | **PASS** | **PASS** | All tabs and forms visible |
| 2 | Responsive layout (no horizontal overflow) | **PASS** | **PASS** | `scrollWidth <= innerWidth + 2` |
| 3 | Google Sign-In & Sign-Up unconfigured notice | **PASS** | **PASS** | Displays `GOOGLE_CLIENT_ID` notice |
| 4 | Invalid email credentials error state | **PASS** | **PASS** | Displays `"Invalid email or password."` |
| 5 | Email + Mobile OTP registration, countdown, wrong OTP error, dual OTP verification | **PASS** | **PASS** | Live `Resend in XXs` & `Code expires in M:SS` verified |
| 6 | Protected route redirect (`/student` → `/login`, `/admin` → `/admin/login`) | **PASS** | **PASS** | Unauthenticated access blocked |
| 7 | Candidate role isolation (`/admin`, `/institution`) & Logout | **PASS** | **PASS** | Authenticated candidate cannot access staff portals; logout clears session |
| 8 | Mobile OTP Sign-In on newly registered account | **PASS** | **PASS** | Dispatches OTP, verifies, and redirects to `/student` |
| 9 | Live Google OAuth Sign-In / Sign-Up in browser | **BLOCKED** | **BLOCKED** | `GOOGLE_CLIENT_ID` is unset in `backend/.env` |
