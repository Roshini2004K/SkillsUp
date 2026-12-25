# SkillsPath – Public Website Gap Analysis

**Date:** 2026-12-19  
**Scope:** Gap assessment across the 7 public website areas, 30 programme detail pages, backend API connectivity, and preservation rules.

---

## 1. Summary of Findings

No functional, visual, or navigation defects were found in the existing SkillsPath public website codebase across the 7 audited areas. All routes, interactive filters, multi-currency fee schedules, form validations, and PHP/MySQL API integrations functioned as designed.

---

## 2. Operational & Environmental Observations

| Item | Observation | Impact | Resolution / Status |
|---|---|---|---|
| **Local PHP API Server (`127.0.0.1:8000`)** | During initial testing, the PHP built-in server on port `8000` stopped between test runs, causing `POST /api/leads.php` to fail to connect. | Temporary local test environment interruption; not a code defect. | Restarted `C:\xampp\php\php.exe -S 127.0.0.1:8000 -t backend\api`; re-tested `POST /api/leads.php` and confirmed HTTP `201` (`"Programme enquiry saved successfully."`). |
| **Lazy-Loaded Offscreen Images (`loading="lazy"`)** | In automated headless checks without gradual scrolling, offscreen `loading="lazy"` course card images and inactive carousel slides had `naturalWidth === 0` before entering the viewport. | Expected browser lazy-loading behaviour. | Verified all unique image asset URLs on `/` (3/3) and `/courses` (8/8) directly via HTTP `GET` — 100% returned HTTP `200`. |
| **Unauthenticated `/api/auth/profile.php` Probe** | Visiting public routes while logged out triggers an expected `401` check on `/api/auth/profile.php` from `PlatformContext` to detect session state. | Expected auth-check behaviour; not an application error. | No change needed; zero non-401 console errors or 5xx responses observed. |

---

## 3. Preservation Rules Compliance

- **SkillsPath Branding & Visual Design:** Preserved intact with zero unnecessary redesigns.
- **PHP/MySQL Backend:** Preserved (`91` PHP files checked, `0` syntax errors; MySQL `skillsup_db` connected with `30` published courses).
- **No Smart Campus / LMS Additions:** No Smart Campus or LMS features added to public pages.
- **Existing Records Untouched:** No existing admission, payment, or enrolment records were altered.
- **No Real Payments:** No real payment gateway activated; fee schedules and EMI calculations remain clearly labeled as Sample / Demo data.
- **Sample/Demo Disclosures:** Verified present on all 7 public website areas (`/`, `/admissions`, `/courses`, `/courses/:slug`, `/fees`, `/about`, `/contact`).
