# My Learning – Security Report

> **Status:** **PASS** (Session-derived identity, role enforcement, cross-student isolation, and immediate refund revocation verified).

---

## Security Controls Verified
1. **Session-Derived Student Identity:** `backend/api/entitlements.php` and `backend/api/enrollments.php` call `requireRole($pdo, ['student'])` and derive `$userId = (int) $candidate['dbId']` strictly from the authenticated `auth_tokens` session, ignoring any user ID in query/body parameters.
2. **Ownership & Cross-Student Isolation:** `EntitlementModel::listForUser($pdo, $userId)` filters `WHERE cae.user_id = :user_id`. Verified in Playwright E2E that Student 2 receives `0` entitlements and cannot view Student 1's enrolled programme.
3. **Payment & Enrolment Truth:** Eligibility is computed server-side in `EntitlementModel::formatEntitlement()` from `applications.status = 'enrolled'`, `payments.status = 'succeeded'`, `enrollments.status = 'active'`, and `course_access_entitlements.entitlement_status = 'active'`.
4. **Immediate Refund Revocation:** `PaymentModel::refundPayment()` transactionally sets `payments.status = 'refunded'`, `enrollments.status = 'suspended'`, and `course_access_entitlements.entitlement_status = 'revoked'`. Verified in Playwright E2E that the programme is immediately removed from active My Learning.
5. **Prepared Statements & CSRF:** All queries use PDO prepared statements (`ATTR_EMULATE_PREPARES => false`); all mutations enforce `X-CSRF-Token` validation.
