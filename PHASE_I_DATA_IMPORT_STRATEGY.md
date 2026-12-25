# Phase I – Real Data Import Strategy

> **Status:** **PASS** (Documented safe 9-step import pipeline; no destructive bulk-overwrite endpoints introduced).

---

## Safe 9-Step Import Pipeline for Verified Institution & Academic Data

1. **Structural Validation:** Validate JSON/CSV schema for `universities`, `programmes`, `courses`, `course_pricing`, and `university_programme_offerings`.
2. **Required Field Checks:** Reject rows missing legal name, `slug`, `duration_months`, `level`, `field`, or `INR`/`USD` base fees.
3. **Duplicate Detection:** Match against existing `slug`, `offering_code`, and `(university_id, course_id, intake_label)` unique keys; never overwrite existing historical rows silently.
4. **Relationship Validation:** Verify `university_id` exists and `partnership_status` is `active` or `provisional` before linking offerings.
5. **Currency & Fee Validation:** Verify positive numeric fees across `INR`, `USD`, `GBP`, `EUR`, `AED` without arbitrary FX conversion.
6. **Dry-Run Import Preview:** Run inside a rolled-back PDO transaction or diff preview showing exact `INSERT` vs `SKIP` counts.
7. **Super Admin Approval Gate:** Require explicit Super Admin confirmation (`requireSuperAdmin()`) + pre-import `mysqldump` backup.
8. **Audit Logging:** Record `admin.bulk_data_import` in `audit_logs` with actor, row counts, and source manifest hash.
9. **Historical Preservation:** Never delete or mutate existing `applications`, `payments`, `payment_receipts`, or `enrollments`.
