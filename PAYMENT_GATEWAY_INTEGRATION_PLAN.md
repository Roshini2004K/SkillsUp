# SkillsPath – Payment Gateway Integration Plan (Future Live Phase)

> **Current Phase Policy:** All payments in staging/demo remain **simulated/demo payments** (`Simulated Card (Demo)`, `Refund (Demo)`). Real-money transactions are **disabled** and must not be activated without business sign-off.

---

## 1. Gateway Selection
- Evaluate PCI-DSS Level 1 compliant processors matching target markets (e.g., **Razorpay** for `INR`, **Stripe** for `USD`/`GBP`/`EUR`/`AED`).
- Use hosted checkout / Payment Element / Checkout Sessions so raw card numbers never touch SkillsPath servers.

## 2. Payment Initiation Flow
- Validate application status (`approved`), active offering (`o.is_active = 1`), and active institution (`u.is_active = 1 AND u.partnership_status IN ('active', 'provisional')`) server-side before creating a gateway order/intent.
- Compute `amount` and `currency` strictly on the server from `university_programme_offerings` / `course_pricing` (never trust client-submitted amounts).
- Store a `pending` row in `payments` with a server-generated `idempotency_key` and gateway `provider_order_id`.

## 3. Signed Webhook Verification
- Create a dedicated `POST /api/webhooks/payments.php` endpoint (exempt from browser CSRF, authenticated strictly via gateway HMAC/RSA webhook signature header + timestamp tolerance).
- Reject unsigned or invalid-signature requests with HTTP `401` and log to `audit_logs`.

## 4. Duplicate Transaction Protection & Idempotency
- Pass an `idempotency_key` on all gateway order/capture/refund API calls.
- Enforce unique constraints on `(provider, provider_payment_id)` and active `payments` per application (`009_payment_active_unique_guard.sql`).
- Make webhook handlers idempotent: if `payments.status` is already `succeeded` (or `refunded`), return HTTP `200` without re-issuing receipts or duplicate enrolments.

## 5. Payment Failure Handling
- On `payment.failed` webhook, transition `payments.status` to `failed`, record `payment_verification_history`, notify the candidate via `NotificationModel`, and allow retry without creating an `enrollment`.

## 6. Refund Reconciliation
- Initiate refunds via gateway API from Super Admin Console (`backend/api/admin/payments.php`), storing `provider_refund_id`.
- On `refund.succeeded` webhook (or synchronous confirmation), run `PaymentModel::refundPayment()` transactionally to:
  - Set `payments.status = 'refunded'`
  - Suspend `enrollments.status = 'suspended'`
  - Revoke `course_access_entitlements.entitlement_status = 'revoked'`
  - Transition `applications.status = 'withdrawn'`
  - Record `audit_logs` and notify the candidate.

## 7. Audit Logging & Compliance
- Log every gateway initiation, webhook receipt, signature failure, verification, and refund in `audit_logs` with `actor_user_id`, `target_type='payment'`, and `provider_payment_id` (never log card PANs or CVVs).
