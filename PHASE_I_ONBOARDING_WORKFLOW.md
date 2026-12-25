# Phase I – Institution Registration & 13-Stage Onboarding Workflow

> **Status:** **PASS** (Implemented in `016_phase_i_institution_onboarding.sql`, `InstitutionOnboardingModel.php`, `/api/institution/register.php`, and `/api/institution/onboarding.php`).

---

## 13-Stage Onboarding Lifecycle

1. **Stage 1 – Institution Registration (`POST /api/institution/register.php`):**
   - Creates `universities` row with `partnership_status = 'provisional'` and `is_active = 0` (**never active on registration**).
   - Creates `institution_onboarding_profiles` row (`onboarding_stage = 'documents_pending'`).
   - Records `institution.registration_received` in `audit_logs`.
2. **Stage 2 – Institution Profile Completion (`POST /api/institution/onboarding.php` `action=update_profile`):**
   - Institution updates `institutionType`, `description`, `jurisdictionCountry`, `registrationNumber`, `address`, `websiteUrl`, and authorized representative details.
3. **Stage 3 – Official Document Submission (`POST /api/institution/documents.php`):**
   - Uploads verification documents to off-webroot `backend/storage/institution_documents/`.
4. **Stage 4 – Super Admin Verification (`POST /api/institution/documents.php` `action=review`):**
   - Super Admin marks each document `verified`, `rejected`, or `reupload_requested` with remarks.
5. **Stage 5 – Partnership Review:** Super Admin reviews legal, regulatory, and profile completeness.
6. **Stage 6 – Partnership Decision (`approve_partnership` / `reject_partnership`):**
   - **Super Admin only** (`requireSuperAdmin()`). Sets `partnership_status = 'active'` and `is_active = 1` on approval, or `'paused'` and `is_active = 0` on rejection.
7. **Stage 7 – Institution Admin Account Provisioning (`POST /api/admin/institution-admins.php`):**
   - Super Admin creates/invites the Institution Admin linked to `institution_users.university_id`.
8. **Stage 8 – MFA Setup (`/admin/login`):** Mandatory TOTP 2FA setup and verification (`totp_enabled = 1`).
9. **Stage 9 – Institution Profile Confirmation:** Institution Admin reviews profile & contact details in `/institution`.
10. **Stage 10 – Academic Programme & Offering Submission (`submit_offering_review`):**
    - Institution Admin submits an offering draft (`is_active = 0`, `offering_review_status = 'submitted'`).
11. **Stage 11 – Super Admin Academic Review (`review_offering`):** Super Admin inspects curriculum, mode, currency, and fee consistency.
12. **Stage 12 – Offering Approval & Publication:** Super Admin sets `offering_review_status = 'approved'` and `is_active = 1` (only if institution is active).
13. **Stage 13 – Institution Onboarding Completed (`onboarding_stage = 'completed'`):** Institution is live for candidate admissions.
