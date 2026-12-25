# SkillsPath – Final University Partner, Institution Admin, Super Admin & Candidate Manual Test Plan

> [!IMPORTANT]
> Use only clearly labelled **TEST** university names (e.g., `TEST Horizon Online University`) and **TEST** candidate/admin accounts. Never use real university names or claim sample universities are verified partners. Never store real passwords, SMTP app passwords, TOTP secrets, or invitation tokens in this document.

## Prerequisites

1. MySQL / MariaDB is running with all migrations applied (including `backend/migrations/021_programme_approval_lifecycle.sql`).
2. Backend PHP 8.2 API is running (e.g. `http://127.0.0.1:8000`) and Frontend Vite dev server is running (`http://localhost:5173`).
3. `backend/.env` has valid `APP_URL=http://localhost:5173` and SMTP settings configured if testing live email delivery.

---

## Step-by-Step End-to-End Manual Test Plan

### 1. Super Admin Login
- **Navigate to:** `http://localhost:5173/admin/login`
- **What to enter:** Your configured Super Admin email and password, then your 6-digit TOTP authenticator code.
- **Click:** **Sign In** → **Verify 2FA**.
- **Expected Result:** Redirected to `/admin` ("Platform Command Center").
- **Evidence:** Screenshot of `/admin` Overview.
- **If it fails:** Verify Super Admin account exists (`users.role = 'admin'`, `is_super_admin = 1`, `status = 'active'`) and system clock is synced for TOTP.

### 2. Create Test University
- **Navigate to:** `/admin` → **Universities** tab.
- **Click:** **+ Add University**.
- **What to enter:**
  - Name: `TEST Horizon Online University`
  - Official Email: `admissions@test-horizon.example.com`
  - Country: `India`
  - Partnership Status: `provisional` (or `active` after verification)
- **Click:** **Create University**.
- **Expected Result:** University appears in the Universities table with a `TEST` name and valid public ID.
- **Evidence:** Screenshot of the newly created university row.
- **If it fails:** Check browser Network tab for `/api/admin/universities.php` response and ensure no duplicate university name exists.

### 3. Create Institution Admin (Invitation)
- **Navigate to:** `/admin` → **Partner Invitations** tab.
- **Click:** **+ Create Institution Admin** → **Send Invitation Link**.
- **What to enter:**
  - University: `TEST Horizon Online University`
  - Full Name: `TEST Institution Admin`
  - Email: `<your-test-inbox-email>`
  - Title: `Director of Online Admissions`
- **Click:** **Invite & Assign Institution Admin**.
- **Expected Result:** Row appears with `Invitation Pending` and `Sent via SMTP` (if SMTP is configured) or a clear SMTP warning if SMTP is not configured.
- **Evidence:** Screenshot of the Partner Invitations table showing the status badge and SMTP result.
- **If it fails:** Check `backend/.env` SMTP configuration (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`) and PHP error logs.

### 4. Verify Invitation Email Arrives
- **Navigate to:** Your test email inbox (and Spam/Junk folder if needed).
- **Expected Result:** Email titled `SkillsPath Institution Admin Invitation — TEST Horizon Online University` arrives with a **Complete Account Setup** button/link pointing to `http://localhost:5173/institution-invite?token=...`.
- **Evidence:** Screenshot of the received email (masking the token).
- **If it fails:** Check the SMTP status badge in Partner Invitations; use **Resend Invite** if needed.

### 5. Click Activation Link
- **Click:** **Complete Account Setup** link in the invitation email.
- **Expected Result:** Opens `/institution-invite?token=...` displaying `TEST Horizon Online University` and `TEST Institution Admin`.
- **Evidence:** Screenshot of the activation page.
- **If it fails:** If expired, click **Resend Invite** in Super Admin → Partner Invitations and use the new link.

### 6. Set Password
- **What to enter:** A strong password (min 8 chars, upper, lower, number, symbol) in **Create password** and **Confirm password** (and SMS OTP if mobile verification is enabled).
- **Click:** **Verify & Activate Account**.
- **Expected Result:** Success message `"Institution Administrator account activated!"` and redirect to `/admin/login`. Trying the same link again shows `"This invitation has already been accepted"`.
- **Evidence:** Screenshot of activation confirmation.
- **If it fails:** Ensure password meets strength rules and both password fields match.

### 7. Institution Admin Login (with TOTP)
- **Navigate to:** `/admin/login`
- **What to enter:** The Institution Admin email and newly set password.
- **Click:** **Sign In**. On first login, scan the TOTP QR code / enter the secret in your authenticator app and enter the 6-digit code.
- **Expected Result:** Redirected to `/institution` showing `TEST Horizon Online University` in the header and all 9 navigation sections.
- **Evidence:** Screenshot of `/institution` Overview.
- **If it fails:** Ensure `users.status = 'active'` and `institution_users.status = 'active'`.

### 8. Complete University Profile
- **Navigate to:** `/institution` → **University Profile**.
- **Click:** **Edit Permitted Fields**.
- **What to enter:** Official phone, website URL (`https://test-horizon.example.com`), physical address, registration number, authorized representative name/email/phone, and description.
- **Click:** **Save Profile**.
- **Expected Result:** Profile saves cleanly and **University Profile Completion** percentage updates on Overview. Verified identity fields (name, country) remain read-only.
- **Evidence:** Screenshot of completed University Profile.
- **If it fails:** Check `/api/institution/onboarding.php` response for validation errors.

### 9. Submit University Documents
- **Navigate to:** `/institution` → **Onboarding & Verification**.
- **What to enter:** Select a required document type (e.g., `Official Institution Registration / Incorporation Evidence`) and choose a test PDF/PNG/JPG file (under 10 MB).
- **Click:** **Upload Document**. Repeat for required documents.
- **Expected Result:** Uploaded documents appear with category, upload date, version `v1`, and status `pending`. Missing required documents list updates automatically.
- **Evidence:** Screenshot of uploaded documents list.
- **If it fails:** Confirm file is PDF/PNG/JPG under 10 MB and `backend/storage/institution_documents` is writable.

### 10. Super Admin Verifies Documents & Partnership
- **Navigate to:** `/admin` → **Verification** tab (logged in as Super Admin).
- **Click:** Inspect `TEST Horizon Online University` → **Verify** on each submitted document (or **Request Reupload** to test rejection/replacement). Then click **Approve Partnership**.
- **Expected Result:** Documents show `verified`, university partnership becomes `active`, and Institution Admin receives in-dashboard notifications.
- **Evidence:** Screenshot of verified documents and active partnership.
- **If it fails:** Check `/api/institution/documents.php` and `/api/institution/onboarding.php` responses.

### 11. Institution Admin Creates a Programme
- **Navigate to:** `/institution` → **My Programmes**.
- **Click:** **+ Create Programme**.
- **What to enter:**
  - Title: `TEST Online MBA in Digital Strategy`
  - Qualification Level: `MBA`
  - Academic Field: `Business & Management`
  - Duration: `24` months
  - Fee (INR): `120000`
  - Short Description: `Sample/Demo 100% online MBA programme for workflow testing.`
- **Click:** **Create Programme**.
- **Expected Result:** Programme is created with status `draft`. It is **not** visible on the public `/courses` page.
- **Evidence:** Screenshot of the draft programme in My Programmes.
- **If it fails:** Ensure all required fields are filled with positive duration and fee.

### 12. Submit Programme for Approval
- **Navigate to:** `/institution` → **My Programmes** (or **Programme Submissions**).
- **Click:** **Submit for Review** on `TEST Online MBA in Digital Strategy`.
- **Expected Result:** Status changes to `submitted for review`, and Super Admin receives an in-dashboard notification.
- **Evidence:** Screenshot of `submitted for review` status.
- **If it fails:** Ensure the programme is in `draft` or `rejected` status.

### 13. Super Admin Reviews Programme
- **Navigate to:** `/admin` → **Programmes** tab.
- **Click:** Filter by `Submitted` or search `TEST Online MBA in Digital Strategy`. Click **View** to inspect details (optionally click **Under Review** or **Reject** with a reason to test correction + resubmission).
- **Expected Result:** Super Admin sees full programme details and submission status.
- **Evidence:** Screenshot of programme details in Super Admin view.
- **If it fails:** Refresh the Programmes list and check `/api/admin/courses.php`.

### 14. Approve and Publish Programme
- **Navigate to:** `/admin` → **Programmes** tab.
- **Click:** **Approve & Publish** on `TEST Online MBA in Digital Strategy`.
- **Expected Result:** Programme status becomes `published`, an active `Online` offering is linked (if the university is active), and Institution Admin receives a notification. University verification status is **not** auto-modified by programme approval.
- **Evidence:** Screenshot of `published` status.
- **If it fails:** Ensure `021_programme_approval_lifecycle.sql` migration has been applied.

### 15. Confirm It Appears on Public Website
- **Navigate to:** `http://localhost:5173/courses` (in an incognito/public window).
- **What to enter:** Search for `TEST Online MBA in Digital Strategy`.
- **Click:** Open the programme detail page.
- **Expected Result:** Programme appears in the public catalogue with `TEST Horizon Online University`, duration, fee, and 100% Online delivery info. Unapproved/draft programmes do **not** appear.
- **Evidence:** Screenshot of public `/courses` card and course detail page.
- **If it fails:** Verify the university is `active`, the course is `published`, and an active `approved` offering exists in `university_programme_offerings`.

### 16. Candidate Registration
- **Navigate to:** `http://localhost:5173/register`
- **What to enter:**
  - First Name: `TEST`
  - Last Name: `Candidate`
  - Email: `test.candidate.<timestamp>@example.com`
  - Password: `<your-test-password>`
  - Accept Terms & Privacy checkboxes.
- **Click:** **Create Account** (complete email/SMS verification if enabled).
- **Expected Result:** Redirected to `/student` Candidate Dashboard.
- **Evidence:** Screenshot of Candidate Dashboard.
- **If it fails:** Check `/api/auth/register.php` or `/api/auth/signup.php` response.

### 17. Candidate Application
- **Navigate to:** `/student/apply` (or click **Apply Now** on `TEST Online MBA in Digital Strategy`).
- **What to enter:** Select `TEST Horizon Online University` and `TEST Online MBA in Digital Strategy`, complete personal, academic, contact details, upload a test document (PDF/PNG/JPG), and accept declaration.
- **Click:** **Submit Application**.
- **Expected Result:** Application reference ID (e.g., `APP-...`) is generated with status `submitted`.
- **Evidence:** Screenshot of `/student/applications` showing the submitted application.
- **If it fails:** Ensure all required steps and document uploads are completed.

### 18. Institution Admin Reviews Application
- **Navigate to:** `/institution` → **Candidate Applications**.
- **Click:** **View Details** on the candidate's application.
- **Expected Result:** Candidate profile, programme, eligibility info, and uploaded documents (viewable securely) are displayed. **Zero payment amounts or receipts are visible.**
- **Evidence:** Screenshot of application details in Institution Portal.
- **If it fails:** Check that the application is linked to `TEST Horizon Online University`.

### 19. Institution Admin Recommends
- **Navigate to:** `/institution` → **Candidate Applications** (expanded or inline card).
- **What to enter:** Recommendation note: `Meets academic eligibility criteria.`
- **Click:** **Recommend Approval**.
- **Expected Result:** Recorded recommendation shows `recommend approve`. Application status does **not** jump to `approved` or `enrolled` (Super Admin decision is still required).
- **Evidence:** Screenshot of recorded recommendation.
- **If it fails:** Ensure application is in `submitted`, `under_review`, or `more_info_required` status.

### 20. Super Admin Makes Final Decision
- **Navigate to:** `/admin` → **Admissions** tab.
- **Click:** Inspect the application, review the Institution Admin's recommendation, enter a review note, and click **Approve**.
- **Expected Result:** Application status updates to `approved` (awaiting payment), audit log records the decision, and candidate sees `approved` in `/student/applications`.
- **Evidence:** Screenshot of `approved` application in Super Admin and Candidate portals.
- **If it fails:** Check `/api/admin.php` (`action: review_application`).

### 21. Candidate Completes Manual/Demo Payment Steps
- **Navigate to:** `/student/payments`
- **Click:** **Proceed to Manual / Demo Payment** for the approved application.
- **Expected Result:** Payment record is created with status `pending` and authoritative server-calculated tuition amount. **My Learning remains locked.**
- **Evidence:** Screenshot of `pending` payment in `/student/payments`.
- **If it fails:** Verify application status is `approved` and `course_pricing` exists for the candidate's currency.

### 22. Super Admin Verifies Payment
- **Navigate to:** `/admin` → **Payments & Enrolments** → **Payments** tab.
- **Click:** **Verify Payment** on the pending payment (with a verification note).
- **Expected Result:** Payment status changes to `succeeded` in a single atomic transaction.
- **Evidence:** Screenshot of `succeeded` payment.
- **If it fails:** Check `/api/admin/payments.php` response; ensure payment is `pending` and amount matches authoritative pricing.

### 23. Confirm Receipt and Enrolment Creation
- **Navigate to:** `/student/receipts` and `/student/enrollments` (Candidate) and `/admin` → **Receipts** (Super Admin).
- **Expected Result:** Exactly one official receipt (`RCP-...`) and one active enrolment (`ENR-...`) are created. Application status is now `enrolled`.
- **Evidence:** Screenshot of Candidate Receipt and Enrolment.
- **If it fails:** Check `payment_receipts` and `enrollments` tables for transaction rollback errors.

### 24. Confirm Enrolment in Super Admin Dashboard
- **Navigate to:** `/admin` → **Payments & Enrolments** → **Enrolments** tab.
- **Expected Result:** `TEST Candidate` appears with `ENR-...`, `TEST Horizon Online University`, `TEST Online MBA in Digital Strategy`, and `active` status.
- **Evidence:** Screenshot of Super Admin Enrolments table.
- **If it fails:** Refresh `/admin` and filter by `TEST Horizon Online University`.

### 25. Confirm Same Enrolment in Correct Institution Admin Dashboard
- **Navigate to:** `/institution` → **Enrolled Candidates**.
- **Expected Result:** The exact same `ENR-...` enrolment for `TEST Candidate` appears under `TEST Horizon Online University`, **without any payment amounts or receipts**.
- **Evidence:** Screenshot of Institution Admin Enrolled Candidates table.
- **If it fails:** Verify `enrollments.university_id` matches `TEST Horizon Online University`.

### 26. Confirm It Does Not Appear in Another University's Dashboard
- **Navigate to:** Log in as an Institution Admin for a **different** university (e.g., University B) → `/institution` → **Enrolled Candidates** and **Candidate Applications**.
- **Expected Result:** `TEST Candidate` and `ENR-...` do **not** appear. Direct API requests with `?universityId=<TEST Horizon ID>` or `?id=<ENR-...>` return `403` or `404`.
- **Evidence:** Screenshot of University B's Enrolled Candidates search showing 0 matching results.
- **If it fails:** Immediately report a cross-tenant isolation bug.

### 27. Confirm Candidate My Learning Access
- **Navigate to:** `/student/courses` (Candidate).
- **Click:** **Open My Learning** on `TEST Online MBA in Digital Strategy` (`/student/learning/<slug>`).
- **Expected Result:** My Learning workspace unlocks and displays course modules/progress.
- **Evidence:** Screenshot of unlocked My Learning page.
- **If it fails:** Check `/api/entitlements.php` for `effectiveUnlocked: true`.

### 28. Confirm Pending / Rejected Payment Does Not Unlock Learning
- **Navigate to:** With a second test application/candidate whose payment is `pending` or `rejected` (`failed`), visit `/student/courses` and `/student/learning/<slug>`.
- **Expected Result:** **My Learning remains locked** (`learning-access-blocked`), no enrolment is created, and no receipt is issued.
- **Evidence:** Screenshot of blocked My Learning state for unpaid/pending/rejected application.
- **If it fails:** Check `EnrollmentModel::formatEnrollment` and `EntitlementModel` gating logic.
