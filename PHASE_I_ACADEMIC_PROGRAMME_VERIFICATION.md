# Phase I – Academic Programme Verification Report

> **Status:** **PASS** (All 30 programmes audited with clear classification separating Sample vs. Verified institutional offerings).

---

## 1. Programme Classification Model
To ensure a public catalogue programme is never misrepresented as officially accredited by every institution:
1. **Platform Sample Programme (`courses.is_sample_record = 1`, `offering_review_status = 'sample'`):** Current 30 programmes in `skillsup_db` used for staging/demo.
2. **Institution-Submitted Programme (`offering_review_status = 'submitted'`, `is_active = 0`):** Draft submitted by an Institution Admin via `POST /api/institution/onboarding.php`.
3. **Institution-Verified Programme (`offering_review_status = 'under_review'`):** Academic board authorization & syllabus under Super Admin review.
4. **Approved Institutional Offering (`offering_review_status = 'approved'`):** Approved by Super Admin.
5. **Published Operational Offering (`is_active = 1` AND `universities.is_active = 1`):** Live for candidate applications.

## 2. Required Verification Fields Confirmed Across All 30 Programmes
All 30 programmes in `skillsup_db` + `courseDetailsContent.js` + `fees.config.js` have verified sample data for: programme title, qualification level, academic discipline, duration, semester count, semester curriculum, subject/module details, learning outcomes, eligibility criteria, admission requirements, assessment structure, learning delivery mode, total programme fees (INR/USD/GBP/EUR/AED), semester-wise fee breakdown, intake info, awarding institution, and sample/demo disclaimers.
