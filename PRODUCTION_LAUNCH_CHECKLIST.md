# SkillsPath – Production Launch Checklist

> **Current Status:** Approved for controlled staging/demo deployment only. **Not** approved for live real-money production until all blockers below are resolved.

---

## 1. Infrastructure & Hosting (Owner Action Required)
- [ ] Provision production hosting (Nginx/Apache + PHP 8.2+ + MySQL 8.0+/MariaDB 10.4+).
- [ ] Configure production DNS and TLS certificates (HTTPS mandatory; HTTP redirects to HTTPS).
- [ ] Enable HSTS (`Strict-Transport-Security: max-age=31536000; includeSubDomains`).

## 2. Environment & Secrets (Owner Action Required)
- [ ] Populate `backend/.env` from [`backend/.env.production.example`](backend/.env.production.example):
  - `APP_ENV=production`
  - `SESSION_COOKIE_SECURE=true`
  - `APP_ENCRYPTION_KEY` (unique 256-bit key, never reused from dev/staging)
  - Least-privilege `DB_USER` / `DB_PASS` (never `root`)
  - Exact `CORS_ALLOWED_ORIGINS` HTTPS origin(s)
  - Production SMTP & SMS OTP credentials
  - Production `GOOGLE_CLIENT_ID`
- [ ] Build frontend with [`frontend/.env.production.example`](frontend/.env.production.example) values (`VITE_API_BASE_URL`, `VITE_GOOGLE_CLIENT_ID`).

## 3. Data & Business Approvals (Owner Action Required)
- [ ] Confirm partner university legal agreements and accreditation disclosures (currently labelled **Sample / Demo**).
- [ ] Review and confirm institution activation statuses (`Aldenbrook University` ID 1 is `is_active=0`; `Harlow Institute of Technology` ID 3 is `is_active=1`).
- [ ] Confirm whether disabled test user `id=21` (`wf-advisor-1797311264@example.edu`) and other demo/test accounts should be excluded from production seed data.
- [ ] Replace sample tuition schedules and demo brochure/syllabus placeholders with approved institutional documents.

## 4. Payments & Financial Compliance (Owner Action Required)
- [ ] Integrate and test live payment gateway per [`PAYMENT_GATEWAY_INTEGRATION_PLAN.md`](PAYMENT_GATEWAY_INTEGRATION_PLAN.md).
- [ ] Complete PCI/compliance review and disable simulated demo payment endpoints in production.

## 5. Pre-Launch Technical Gate (Verified in Phase F.2 / G)
- [x] `npm run build` passes with 0 errors and split chunks (`index` < 300 kB).
- [x] `php -l` passes across all 87 backend PHP files.
- [x] 30 published courses and 40 offerings verified in `skillsup_db`.
- [x] Role-based access control, TOTP 2FA, CSRF, document authorization, and cross-institution isolation verified.
- [x] Automated MySQL backup & restore procedure tested and verified.
