# Phase I – Institution-Specific Offering Review Report

> **Status:** **PASS** (All 40 existing offerings accounted for and preserved with `offering_review_status = 'sample'`; offering review workflow implemented).

---

## 1. Summary of 40 Existing Offerings
- **Total Offerings:** 40 (all preserved with `offering_review_status = 'sample'`).
- **Active Operational Offerings (`o.is_active = 1 AND u.is_active = 1`):** 36 (Crestwood: 9, Harlow: 9, Meridian: 8, Northbridge: 10).
- **Inactive Institution Offerings (`u.is_active = 0`):** 4 (Aldenbrook University ID 1 — excluded from public application selection).

## 2. Institution-Specific Offering Review Workflow
- Institution Admins submit new offerings via `POST /api/institution/onboarding.php` (`action = 'submit_offering_review'`), which inserts the offering with `is_active = 0` and `offering_review_status = 'submitted'`.
- Super Admin reviews and approves/rejects offerings via `action = 'review_offering'`, enforcing that `is_active = 1` can only be set when `offering_review_status = 'approved'` and the parent institution is `active` (`is_active = 1`).
