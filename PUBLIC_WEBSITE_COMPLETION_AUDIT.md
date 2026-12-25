# SkillsPath – Public Website Completion Audit

**Audit Date:** 2026-12-19  
**Scope:** Complete end-to-end audit of all seven SkillsPath public website areas across Desktop (`1440 × 900`) and Mobile (`390 × 844`), including frontend routing, UI/UX responsiveness, interactive features, multi-currency fee calculations, PHP/MySQL backend integration, and preservation compliance.

---

## 1. Executive Summary

All **seven (7) public website areas** and all **30 programme detail pages** (`/courses/:slug`) were audited and verified via Vite production build, PHP syntax checks, API/MySQL persistence checks, and automated Playwright browser testing on Desktop (`1440 × 900`) and Mobile (`390 × 844`).

| # | Public Website Area | Primary Route(s) | Desktop (`1440×900`) | Mobile (`390×844`) | Overall Status |
|---|---|---|---|---|---|
| 1 | **Homepage** | `/` | PASS | PASS | **PASS** |
| 2 | **Admissions** | `/admissions` | PASS | PASS | **PASS** |
| 3 | **Course Catalog** | `/courses` | PASS | PASS | **PASS** |
| 4 | **Course Details (All 30 Programmes)** | `/courses/:slug` (30 routes) | PASS | PASS | **PASS** |
| 5 | **Fees Structure** | `/fees` | PASS | PASS | **PASS** |
| 6 | **About Us** | `/about` | PASS | PASS | **PASS** |
| 7 | **Contact Us** | `/contact` | PASS | PASS | **PASS** |

---

## 2. Detailed Area-by-Area Audit

### 2.1 Homepage (`/`)
- **Implementation:** `frontend/src/pages/HomePage.jsx`
- **Sections Verified:** 14 `<section>` blocks rendered cleanly, including `HeroCarousel`, `PartnerMarquee`, `WhyChooseSkillsPath`, `LearningCategories`, `InDemandCourses`, `ProgramFinder` (`#programs`), `AmbitionsShowcase`, `OnlineHybridSection`, `LearningExperience`, `StatsPanel`, `JourneySection`, `AdmissionsSection`, and `AlumniCard` grid.
- **Discovery & Interactivity:** `ProgramFinder` (`#programs`) rendered 5 filter `<select>` controls, 30 interactive buttons/chips, and 6 initial programme cards; selecting the `Business & Management` area chip dynamically filtered results to 2 cards.
- **Responsive & Assets:** `0px` horizontal overflow on Desktop and Mobile; all 3 hero/unique image URLs returned HTTP `200`; `0` console errors; `0` failed requests; visible sample/demo disclosures present.

### 2.2 Admissions (`/admissions`)
- **Implementation:** `frontend/src/pages/AdmissionsPage.jsx`, `frontend/src/components/admissions/AdmissionApplicationForm.jsx`
- **Verified Features:** 60 interactive buttons/links, `#application-form` section, programme-specific document checklist builder, eligibility guidance, admission timeline, and FAQ accordion.
- **Validation & API Integration:** Empty form submission triggered 11 validation/alert indicators. Valid submission (`#mvp-name`, `#mvp-email`, `#mvp-mobile`, `#mvp-programme`, `#mvp-qual`, `#mvp-consent`) posted to `POST /api/leads.php`, returning HTTP `201` (`"Programme enquiry saved successfully."`).
- **Responsive & Assets:** `0px` horizontal overflow on Desktop and Mobile; `0` broken images; `0` console errors; visible sample/demo disclosures present.

### 2.3 Course Catalog (`/courses`)
- **Implementation:** `frontend/src/pages/CoursesPage.jsx`, `frontend/src/components/programs/CourseCompareModal.jsx`
- **Search, Filters, Sorting & Comparison:**
  - Initial catalogue displayed `Showing 30 programmes`.
  - Searching `"MBA"` in `#cat-search-input` filtered results to `Showing 6 programmes`.
  - Sorting via `#cat-sort` (`fee-asc`) reordered cards from `Executive MBA in Business Administration` to `Performance Marketing & Growth Analytics Sprint`.
  - Sidebar filter `<select>` controls (6 controls) updated the filtered result count dynamically.
  - Selecting 2 programmes for comparison and clicking **Compare Now** opened the side-by-side comparison modal (`[role="dialog"]`).
- **Responsive & Assets:** `0px` horizontal overflow on Desktop and Mobile; all 8 unique image URLs returned HTTP `200`; `0` console errors; `0` failed requests; visible sample/demo disclosures present.

### 2.4 Course Details – All 30 Programmes (`/courses/:slug`)
- **Implementation:** `frontend/src/pages/CourseDetailPage.jsx`, `frontend/src/data/courseDetailsContent.js`, `frontend/src/data/courseDetailsSectionData.js`, `frontend/src/data/programs.js`
- **Coverage:** All **30/30** published programmes returned by `GET /courses.php` were loaded in Playwright on both Desktop (`1440 × 900`) and Mobile (`390 × 844`).
- **Distinct Content & Required Sections:**
  - **30 distinct `<h1>` headings** and **30 distinct programme overview/about descriptions** verified.
  - **30/30** pages rendered eligibility criteria, duration, curriculum/semester structure, fees/EMI details, and admissions/apply CTAs.
- **Responsive & Assets:** `0/30` pages had horizontal overflow, broken visible images, console errors, or failed API requests on Desktop or Mobile.

### 2.5 Fees Structure (`/fees`)
- **Implementation:** `FeesPublicPage` in `frontend/src/pages/public/PublicPages.jsx`, `frontend/src/data/fees.config.js`, `frontend/src/components/FeeCalculator.jsx`
- **Multi-Currency Verification (`#fees-country-select`):**
  All 5 supported markets rendered distinct static Sample/Demo fee schedules and monthly 0% EMI figures (verified on `Executive MBA in Business Administration`, 24 mo):
  - **India (`IN` / `INR`):** `₹1,80,000` (`₹7,500/mo`)
  - **United States (`US` / `USD`):** `$4,800` (`$200/mo`)
  - **United Kingdom (`GB` / `GBP`):** `£3,850` (`£160/mo`)
  - **European Union (`EUR` / `EUR`):** `€4,400` (`€183/mo`)
  - **United Arab Emirates (`AE` / `AED`):** `AED 17,500` (`AED 729/mo`)
- **Responsive & Assets:** `0px` horizontal overflow on Desktop and Mobile; `0` console errors; `0` failed requests; Sample/Demo pricing disclosure clearly displayed.

### 2.6 About Us (`/about`)
- **Implementation:** `frontend/src/pages/AboutPage.jsx`
- **Verified Content & Links:** Headline `"Learning That Moves You Forward"`, mission/offerings cards (`MBA Programmes`, etc.), internal navigation CTAs (2 internal links checked, `0` broken/404 links), and Sample/Demo disclosure text verified.
- **Responsive & Assets:** `0px` horizontal overflow on Desktop and Mobile; `0` broken images; `0` console errors; `0` failed requests.

### 2.7 Contact Us (`/contact`)
- **Implementation:** `frontend/src/pages/ContactPage.jsx`, `backend/api/contact.php`, `backend/models/ContactModel.php`
- **Validation & API Persistence:**
  - Empty form submission triggered 7 validation error alerts (`.sp-ac-err-msg` / `[role="alert"]`).
  - Valid submission (`#full-name`, `#email-address`, `#country`, `#enquiry-category`, `#mobile-number`, `#message`, consent checkbox) posted to `POST /api/contact.php`, returning HTTP `201` (`"Contact message submitted successfully."`).
  - Verified database persistence in MySQL `skillsup_db.contact_messages` (row `id = 14` created for `qa-audit-test@example.com`).
- **Responsive & Assets:** `0px` horizontal overflow on Desktop and Mobile; `0` broken images; `0` console errors; `0` failed requests; Sample/Demo disclosure text verified.

---

## 3. Global Navigation, Footer & Mobile Drawer Verification

- **Navbar & Footer Routes:** All **20 unique internal routes** referenced across `<header>` and `<footer>` (`/`, `/admissions`, `/about`, `/program`, `/stories`, `/faq`, `/contact`, `/student`, `/login?next=%2F`, `/apply`, `/courses/executive-mba-business-administration`, `/courses/mba-business-analytics-ai`, `/courses`, `/universities`, `/scholarships`, `/careers`, `/resources`, `/verify`, `/terms`, `/privacy`) resolved with valid pages and `0` NotFoundPage (`404`) responses.
- **Mobile Navigation (`390 × 844`):** Mobile menu toggle button located and verified to open the navigation drawer (`document.body.style.overflow === 'hidden'`).
- **Empty / `#` Links:** `0` empty or `#` href links found across all 6 core pages on Desktop and Mobile.
