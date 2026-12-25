# Phase H – Admissions Workflow Audit Report

> **Status:** **PASS** (All 16 stages of the Candidate → Institution Admin → Super Admin → Payment → Smart Campus journey verified end-to-end).

---

## 1. 16-Stage Admission Journey Verification

| Stage | Description | API / UI Component | Role & Permissions | Status |
|---:|---|---|---|---|
| 1 | Browse programmes | `/courses`, `/api/courses.php` | Public | **PASS** |
| 2 | View programme details | `/courses/:slug` (`CourseDetailPage.jsx`) | Public | **PASS** |
| 3 | Check eligibility | `/eligibility`, `#eligibility` on detail page | Public | **PASS** |
| 4 | Register or log in | `/register`, `/login`, `/api/auth/login.php` | Candidate (`student`) | **PASS** |
| 5 | Select institution & offering | `AdmissionApplicationForm.jsx`, `/api/offerings.php` | `student` (active offerings only) | **PASS** |
| 6 | Complete application | Multi-step form + draft save (`save_draft`) | `student` + CSRF | **PASS** |
| 7 | Upload & re-upload documents | `POST /api/documents.php` (multipart PDF/JPG/PNG) | `student` + CSRF | **PASS** |
| 8 | Submit application | `POST /api/applications.php` (`action=submit`) | `student` + CSRF + deadline/uni guard | **PASS** |
| 9 | Institution Admin reviews documents | `/institution`, `GET /api/institution/applications.php` | `institution_admin` (2FA + scoped) | **PASS** |
| 10 | Institution Admin recommends decision | `POST /api/institution/applications.php` (`submit_recommendation`) | `institution_admin` (scoped to `university_id`) | **PASS** |
| 11 | Super Admin makes final decision | `/admin`, `POST /api/admin.php` (`review_application`) | `admin` (2FA) | **PASS** |
| 12 | Candidate sees application result | `/student/applications` + notifications | `student` (owner-scoped) | **PASS** |
| 13 | Candidate completes simulated payment | `/student/payments`, `POST /api/payments.php` | `student` (approved apps only, demo) | **PASS** |
| 14 | Super Admin verifies payment | `/admin` (`AdminPaymentsSection`), `POST /api/admin/payments.php` | `admin` (2FA) | **PASS** |
| 15 | Enrolment & receipt generated | `enrollments`, `payment_receipts`, `course_access_entitlements` | Transactional PDO | **PASS** |
| 16 | Smart Campus access granted | `/campus`, `GET /api/campus.php` | `student` with active entitlement | **PASS** |

---

## 2. Controls & Error Handling Verified
- **Inactive Institution & Expired Deadline Guard:** `ApplicationModel::validateSelectedOffering()` rejects offerings where `u.is_active = 0`, `o.is_active = 0`, or `application_deadline < UTC_DATE()`.
- **Cross-Tenant Isolation:** `institution_admin` cannot view or recommend on applications belonging to another university (`403`).
- **Role Boundaries:** `student` cannot access `/api/admin/*` or `/api/institution/*` (`403`); `institution_admin` cannot approve/reject applications or verify/refund payments (`403`).
- **CSRF & Auth:** State-changing requests without `X-CSRF-Token` return `403`; disabled/suspended accounts (`user_id = 21`) cannot log in or use existing tokens (`401`).
