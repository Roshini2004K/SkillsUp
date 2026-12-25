# Phase I – Institution Admin Account Readiness & Provisioning Checklist

> **Status:** **PASS** (Role boundaries, institution scoping, MFA, and suspension checks verified).

---

## 1. Security Invariants Verified
- **Institution Scoping:** `requireInstitutionAdmin()` resolves `institution_users.university_id` and rejects cross-institution queries or recommendations with `403`.
- **MFA Required:** `resolveAuthSessionContext()` and `requireRole()` require `totp_enabled = 1` and `mfa_verified = 1` for all `institution_admin` and `admin` sessions.
- **Suspended Account Rejection:** `users.status !== 'active'` (and `institution_users.status !== 'active'`) blocks login and invalidates existing sessions.
- **Privilege Separation:** Institution Admins **cannot** approve their own partnership (`403`), approve/reject final admissions (`403`), verify/refund payments (`403`), or manage other institutions (`403`).

## 2. Provisioning Checklist for Real Institutions
- [ ] Partnership approved (`partnership_status = 'active'`, `is_active = 1`) by Super Admin.
- [ ] Authorized representative verified via `authorized_rep_id` document.
- [ ] Account provisioned via Super Admin (`POST /api/admin/institution-admins.php`) or invite (`institution-invite.php`) — never using shared generic passwords.
- [ ] Institution Admin completes TOTP 2FA enrollment on first `/admin/login`.
- [ ] Primary contact designation (`is_primary`) confirmed.
