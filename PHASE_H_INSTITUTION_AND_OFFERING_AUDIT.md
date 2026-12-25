# Phase H – Institution & Offering Audit Report

> **Status:** **PASS** (All 5 institutions and 40 offerings audited; zero unauthorized status changes or deletions).

---

## 1. Existing Partner Institutions (`skillsup_db.universities`)

| ID | Public ID | Institution Name | Country | Partnership Status | `is_active` | Total Offerings | Active Offerings |
|---:|---|---|---|---|---:|---:|---:|
| 1 | `univ-ce703e061771` | **Aldenbrook University** | UK | `active` | `0` (Inactive) | 4 | **0** |
| 2 | `univ-96d70f84a4a5` | **Crestwood School of Business** | India | `active` | `1` (Active) | 9 | **9** |
| 3 | `univ-51769fb8944c` | **Harlow Institute of Technology** | UK | `active` | `1` (Active) | 9 | **9** |
| 4 | `univ-9adf832df503` | **Meridian Institute of Management** | India | `active` | `1` (Active) | 8 | **8** |
| 5 | `univ-4bc68840be99` | **Northbridge University** | India | `active` | `1` (Active) | 10 | **10** |
| **Total** | — | **5 Institutions (Sample/Demo)** | — | — | **4 Active, 1 Inactive** | **40** | **36 Active** |

### Key Observations & Eligibility Rules
- **Aldenbrook University (ID 1)** has `is_active = 0`:
  - `GET /api/offerings.php` excludes its 4 offerings from public application selection (`36` active offerings returned).
  - `OfferingModel::create()` and `OfferingModel::update()` block creating or activating offerings for Aldenbrook while `is_active = 0`.
  - `ApplicationModel::validateSelectedOffering()` and `PaymentModel` reject applications or payments targeting inactive institutions.
  - Because `pg-diploma-data-analytics` and `mba-business-analytics-ai` only have offerings under Aldenbrook University, those 2 programmes currently show `0` active intakes until Aldenbrook is activated or another active institution adds an offering.
- **Harlow Institute of Technology (ID 3)** remains `is_active = 1` with 9 active offerings, preserved per owner decision.

---

## 2. Institution Onboarding & Admin Readiness (H.6)

### Documented Onboarding Lifecycle
1. **Institution Registration / Profile Submission:** Super Admin creates/updates the institution record in `AdminPortalPage` (`POST /api/admin/universities.php`) with `partnership_status = 'provisional'` or `'paused'` until agreements are signed.
2. **Partnership Review & Super Admin Approval:** Legal/charter/accreditation evidence is verified offline; Super Admin sets `partnership_status = 'active'` and `is_active = 1`.
3. **Institution Admin Account Provisioning:** Super Admin issues an invite (`POST /api/admin/institution-admins.php`) creating a `institution_users` mapping and `institution_admin_invitations` token.
4. **MFA Enforcement:** Upon accepting the invite (`POST /api/auth/institution-invite.php`), the Institution Admin must enroll TOTP 2FA (`totp_enabled = 1`) and sign in via `/admin/login` (`mfa_verified = 1`).
5. **Offering & Application Responsibilities:**
   - Institution Admins view **only** their assigned institution's offerings (`GET /api/institution/offerings.php`) and applications (`GET /api/institution/applications.php`).
   - Institution Admins can submit **recommendations** (`recommend_approve`, `recommend_more_info`, `recommend_reject`), but **cannot** perform final admission approval, payment verification, refunds, or cross-institution access (`403`).

### Owner Confirmation Required for Institutions
- Confirm legal entity names, registered campus addresses, statutory recognition/accreditation IDs, and signed MoUs for all 5 sample institutions.
- Confirm whether **Aldenbrook University (ID 1)** should remain `is_active = 0` or be activated for staging/launch.
