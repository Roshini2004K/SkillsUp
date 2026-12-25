# Phase H – Owner Information & Decisions Required Before Production Launch

> **Current Policy:** All missing legal, institutional, academic, and payment details are clearly disclosed as **Sample / Demo** or **Pending Owner Confirmation** across the platform.

---

## 1. Business & Legal Information (H.8)
- [ ] **Registered Legal Entity Name & Registration Number** (for Footer, Terms & Conditions `/terms`, and Privacy Policy `/privacy`).
- [ ] **Registered Office Address & Official Support Phone/Email** (currently demo/placeholder contact details on `/contact` and `/about`).
- [ ] **Designated Data Protection / Grievance Officer Contact** (required for `/privacy` compliance).
- [ ] **Final Approved Terms & Conditions, Privacy Policy, and Cookie Policy** (reviewed by legal counsel).
- [ ] **Official Refund & Cancellation Policy** (window in days, non-refundable registration fee rules, pro-rata terms).

## 2. Partner Institutions & Accreditations (H.4 / H.6)
- [ ] **Signed Partner University Agreements / MoUs** for the 5 sample institutions (or replacement with real partner institutions).
- [ ] **Official Statutory Approvals & Accreditation IDs** (e.g., UGC-DEB, AICTE, QAA, or regional equivalents — currently withheld and labelled *Awaiting Institutional Confirmation*).
- [ ] **Activation Decision for Aldenbrook University (ID 1):** Confirm whether Aldenbrook (`is_active = 0`) should be activated or remain paused (note: `pg-diploma-data-analytics` and `mba-business-analytics-ai` currently have 0 active offerings while Aldenbrook is inactive).
- [ ] **Harlow Institute of Technology (ID 3):** Confirm whether Harlow (`is_active = 1`) should remain active or be paused.

## 3. Academic Content & Fees (H.1 – H.3)
- [ ] **Verified Partner Syllabi & Credit Weightages** to replace sample semester/subject outlines and sample assessment weightages.
- [ ] **Final Approved Tuition Schedules & Registration/Exam Fees** (currently sample schedules in INR, USD, GBP, EUR, AED).
- [ ] **Scholarship Quotas & Eligibility Rules** (currently labelled *Pending Partner Sign-Off* on `/scholarships`).
- [ ] **Official PDF Brochures & Syllabus Downloads** (currently client-generated sample summaries).

## 4. Infrastructure & Live Payments (Phase G)
- [ ] **Staging / Production Hosting, Domain, and TLS Certificates.**
- [ ] **Production Secrets** (`APP_ENCRYPTION_KEY`, least-privilege DB credentials, SMTP, SMS OTP, Google OAuth Client ID).
- [ ] **Live Payment Gateway Selection & Merchant KYC** (Razorpay/Stripe) per [`PAYMENT_GATEWAY_INTEGRATION_PLAN.md`](PAYMENT_GATEWAY_INTEGRATION_PLAN.md).
