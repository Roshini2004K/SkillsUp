# My Learning – Requirements Audit

> **Scope:** Simplified **My Learning** in the existing Candidate/Student dashboard (`/student/courses` + `/student/learning/:courseSlug`), strictly excluding Smart Campus / LMS functionality.

---

## 1. Existing Functionality Audited
- **Candidate Dashboard & Navigation:** `StitchDashboardShell.jsx` already includes `{ to: '/student/courses', label: 'My Learning' }` under `MY EDUCATION`; `PortalLayout.jsx` (`ACCOUNT_SECTION_LINKS`) updated from `My Courses` to `My Learning`.
- **Enrolment, Payment & Entitlement APIs:**
  - `GET /api/entitlements.php` (`EntitlementModel::listForUser()`)
  - `GET /api/enrollments.php` (`EnrollmentModel::listForUser()`)
  - `POST /api/payments.php` & `POST /api/admin/payments.php` (`verify_payment`, `reject_payment`, `refund_payment`)
- **Gap Identified & Fixed:**
  - `StudentCoursesPage` previously linked **Launch Classroom →** to `/campus/course/:courseSlug` (Smart Campus LMS) and displayed restricted entitlements, without programme images, qualification type, duration, or an error Retry button.
  - `EntitlementModel::baseSelectSql()` did not return `programmeType`, `durationMonths`, or `enrolledAt`.
  - Both were updated cleanly while reusing `course_access_entitlements`, `enrollments`, `payments`, and `applications` tables (zero new tables or duplicate systems).
