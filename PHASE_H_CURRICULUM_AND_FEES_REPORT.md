# Phase H – Curriculum & Fees Validation Report

> **Status:** **PASS** (30/30 programmes validated for duration-to-semester alignment and multi-currency fee reconciliation).

---

## 1. H.2 – Semester & Curriculum Validation

| Duration / Qualification Tier | Programme Count | Semester / Term Structure | Subjects per Term | Total Subjects |
|---|---:|---|---:|---:|
| **36 Months** (Bachelor's Degrees: BBA, B.Sc., B.Com., B.A., B.Tech.) | 5 | 6 Semesters | 3 | 18 |
| **24 Months** (Master's & MBAs: Executive MBA, MBA, M.Sc., M.Ed., LL.M.) | 11 | 4 Semesters | 3 | 12 |
| **9–12 Months** (PG Diplomas & Diplomas) | 8 | 2 Semesters | 2–3 | 4–6 |
| **3–6 Months** (Professional Certificates & Short Courses) | 6 | 2 Modules / Terms | 2 | 4 |
| **Total** | **30** | **100% Aligned** | — | — |

### Curriculum Completeness Verified
- Every semester/term includes:
  - Semester title (`sem` + `title`)
  - Subject list (`subjects[]` with code, title, `explores`, `learn`, `matters`)
  - Learning outcomes (`outcomes[]`) mapped to semesters
  - Assessment methods (`assessmentMethod`, explicitly labelled *Sample — weightage awaiting confirmation*)
  - Applied/capstone or practical components (`practice[]`)
- **Disclaimer:** All curriculum structures are **Sample / Demo academic outlines**, not verified partner university syllabi.

---

## 2. H.3 – Fees & Payment Information Audit

### Findings & Fixes Implemented
1. **Gap Found:** `backend/models/CourseModel::listPublished()` previously returned `feeInr` without the full `pricing` map from `course_pricing`, and `frontend/src/data/fees.config.js` (`FEE_LIST_PROGRAMS`) only contained the first 10 programmes (`id: 0..9`). As a result, programmes `11..30` resolved `USD` pricing as `0` (`feeAvailable: false`) on the frontend.
2. **Fixes Applied:**
   - Updated [`backend/models/CourseModel.php`](backend/models/CourseModel.php) (`listPublished()` + `formatCourse()`) to attach the active `pricing` map (`INR`, `USD`, `GBP`, `EUR`, `AED`) from `course_pricing` for all 30 published courses.
   - Updated [`frontend/src/data/fees.config.js`](frontend/src/data/fees.config.js) to include all 30 programmes (`id: 0..29`) matching the exact `skillsup_db.course_pricing` values.
   - Updated [`frontend/src/pages/CourseDetailPage.jsx`](frontend/src/pages/CourseDetailPage.jsx) (`#fees-section`) to display a reconciled **Sample Semester/Term Fee Breakdown** across each programme's semester count, explicitly noting that semester totals reconcile to the total programme fee and that payments are **simulated/demo only**.

### Fee Reconciliation Summary
- **INR & USD Reconciliation:** **30 / 30 programmes** match across `skillsup_db.course_pricing`, `/api/courses.php`, `fees.config.js`, `CourseDetailPage`, `CoursesPage`, `AdmissionApplicationForm`, and `StudentPaymentsPage` (**0 mismatches**).
- **Additional Charges & Registration Fee:** Supported via `course_pricing.additional_charges` and `coursePricingService.js` (`registrationCharge`); currently `0` in demo schedules and explicitly disclosed as subject to partner confirmation.
- **Refund & Demo Payment Policy:** Simulated/demo payments only (`Simulated Card (Demo)`, `Refund (Demo)`). Refunds revoke `course_access_entitlements`, suspend `enrollments`, and transition `applications.status` to `withdrawn`.
