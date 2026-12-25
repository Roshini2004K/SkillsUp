# Phase I – Institution Onboarding Dashboard

> **Status:** **PASS** (Implemented in `InstitutionPortalPage.jsx` and `AdminUniversitiesSection.jsx`).

---

## 1. Institution Portal (`/institution` → `Onboarding & Verification` Tab)
- Displays the institution's current `onboardingStage`, `partnershipStatus`, active/provisional badge, and Super Admin `onboardingRemarks`.
- Displays the **11-step onboarding checklist** (`registration_received` through `completed`).
- Provides configurable verification document upload (`uploadInstitutionDocumentApi`) and live status tracking (`pending`, `verified`, `reupload_requested`, `rejected`) strictly scoped to the logged-in Institution Admin's `university_id`.

## 2. Super Admin Portal (`/admin` → `Universities` → `Institution Onboarding & Verification Queue`)
- Lists all institutions' onboarding stages, checklist completion (`X/11`), and uploaded verification documents.
- Provides Super Admin-only controls to **Verify Doc**, **Request Re-upload**, **Approve Partnership**, and **Reject Partnership**.
- Preserves existing navbar, footer, branding, and `.sp-card-box` design system.
