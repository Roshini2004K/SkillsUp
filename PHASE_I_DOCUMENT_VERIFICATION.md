# Phase I – Institution Document Verification & Storage

> **Status:** **PASS** (Implemented in `institution_documents` table, `backend/api/institution/documents.php`, and `backend/storage/institution_documents/.htaccess`).

---

## 1. Configurable Document Requirements (`InstitutionOnboardingModel::getRequiredDocuments()`)
Requirements adapt dynamically by `institution_type` (`university`, `college`, `specialist_institute`, `edtech_partner`) and `jurisdiction_country`:
- **All Institutions (Mandatory):**
  1. Official Institution Registration / Incorporation Evidence (`incorporation_registration`)
  2. Official Institutional Address Evidence (`address_proof`)
  3. Authorized Representative Identity & Authorization Letter (`authorized_rep_id`)
  4. Signed SkillsPath Partnership Agreement (`partnership_agreement`)
- **Jurisdiction-Specific Regulatory Recognition:**
  - `India`: UGC / AICTE / Statutory Recognition Evidence (`statutory_recognition`, mandatory for degree/diploma institutions; optional for `edtech_partner`)
  - `United Kingdom`: OfS / QAA / UK Degree-Awarding Power Evidence
  - `Other`: Government / Regulatory Recognition Evidence
- **Degree / Academic Institutions:** Academic Board / Senate Programme Authorization (`academic_program_auth`).

## 2. Security & Lifecycle Controls
- **Off-Webroot Storage:** Files are stored in `backend/storage/institution_documents/` protected by `.htaccess` (`Require all denied`).
- **Validation:** `finfo(FILEINFO_MIME_TYPE)` restricts uploads to `PDF`, `PNG`, and `JPG` up to 10 MB.
- **Versioning & Re-upload:** `replacesDocumentId` increments `version_no`, marks prior version `is_current = 0`, and resets status to `pending`.
- **Review & Audit:** Super Admin only (`requireSuperAdmin()`) can set `verified`, `rejected`, or `reupload_requested` with `reviewer_remarks` and `audit_logs` entries.
- **Authorized Downloads:** `GET /api/institution/documents.php?id=...` verifies `admin` or `institution_admin` owning the matching `university_id` (`403` cross-tenant).
