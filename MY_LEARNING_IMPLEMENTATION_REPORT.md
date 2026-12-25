# My Learning – Implementation Report

> **Status:** **PASS** (Database-backed My Learning page and simple programme learning overview implemented without any Smart Campus or LMS features).

---

## 1. Files Modified
- [`backend/models/EntitlementModel.php`](backend/models/EntitlementModel.php) — Added `programmeType`, `durationMonths`, and `enrolledAt` to `baseSelectSql()` and `formatEntitlement()`.
- [`frontend/src/components/portal/PortalLayout.jsx`](frontend/src/components/portal/PortalLayout.jsx) — Updated `/student/courses` label to `My Learning`.
- [`frontend/src/pages/student/StudentPortalPages.jsx`](frontend/src/pages/student/StudentPortalPages.jsx) — Updated `StudentCoursesPage` (`My Learning`) and added `StudentLearningOverviewPage` (`/student/learning/:courseSlug`).
- [`frontend/src/App.jsx`](frontend/src/App.jsx) — Added `<Route path="/student/learning/:courseSlug" ... />` protected by `<RequireRole allowedRoles={['student']}>`.

## 2. UI & Eligibility Behaviour Implemented
- **Strict Eligibility:** Displays only records where `effectiveUnlocked === true` (approved application `status='enrolled'`, verified payment `status='succeeded'`, active `enrollments.status='active'`, active `course_access_entitlements.entitlement_status='active'`).
- **Card Fields:** Programme image (`getCourseMedia`), programme name, institution name, qualification/programme type, programme duration, enrolment date, `Active Enrolment` badge, and **Continue Learning →** button.
- **States:** Loading state, empty state explaining that paid and enrolled programmes appear here, and error state with **Retry** button.
- **Simple Overview (`/student/learning/:courseSlug`):** Verifies active enrolment from `/api/entitlements.php` and displays programme metadata, summary, and links to `/student/courses`, `/courses/:slug`, and `/student/receipts` — **zero** video lessons, assignments, quizzes, progress tracking, certificates, or LMS dashboards.
