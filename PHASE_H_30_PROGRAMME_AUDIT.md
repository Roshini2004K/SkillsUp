# Phase H – Complete 30-Programme Catalogue Audit

> **Scope:** All 30 published programmes in `skillsup_db` and `frontend/src/data/` audited individually across all 20 required academic, financial, intake, and disclaimer dimensions. All university names, syllabi, fees, and intake dates are **Sample / Demo Data** awaiting formal partner confirmation.

## 1. Summary
- **Total Published Programmes Audited:** 30 / 30 (**PASS**)
- **Semester & Curriculum Completeness:** 30 / 30 have duration-aligned semesters, subject titles, subject descriptions, learning outcomes, skills, eligibility, assessment methods, career pathways, and FAQs (**PASS**).
- **Fee Reconciliation (INR & USD):** 30 / 30 match between `skillsup_db.course_pricing`, `backend/models/CourseModel.php`, and `frontend/src/data/fees.config.js` (**PASS** after fixing `CourseModel::listPublished()` and `fees.config.js`).
- **Offering Availability Note:** 28 / 30 programmes have active offerings; 2 programmes (`pg-diploma-data-analytics` and `mba-business-analytics-ai`) have 2 offerings each under **Aldenbrook University** (ID 1, `is_active = 0`), resulting in `0/2` active offerings until Aldenbrook is activated by business approval.

## 2. Individual 30-Programme Audit Matrix

| # | Programme Name (`slug`) | Field | Qualification | Duration | Sems / Subj | Outcomes / Skills | Elig / Assess / Mode | Fees (INR / USD) | Careers / FAQs | Offerings (Active/Total) | Sample Disclaimer | Status |
|---:|---|---|---|---:|---:|---:|---|---:|---:|---:|:---:|:---:|
| 1 | **Executive MBA in Business Administration** (`executive-mba-business-administration`) | Management | MBA | 24 mo | 4 / 12 | 6 / 6 | Yes / Yes / Online & Hybrid | ₹1,80,000 / $4,800 | 4 / 4 | 2/2 Active | Sample / Demo | **PASS** |
| 2 | **MBA in Digital Finance and Fintech** (`mba-digital-finance-fintech`) | Finance | MBA | 24 mo | 4 / 12 | 6 / 6 | Yes / Yes / Online & Hybrid | ₹1,95,000 / $5,100 | 4 / 4 | 2/2 Active | Sample / Demo | **PASS** |
| 3 | **PG Diploma in Data Analytics** (`pg-diploma-data-analytics`) | Analytics & AI | PG Diploma | 12 mo | 2 / 6 | 6 / 6 | Yes / Yes / 100% Online | ₹1,15,000 / $2,950 | 4 / 4 | 0/2 (Uni Inactive) | Sample / Demo | **PASS** |
| 4 | **MBA in Business Analytics and AI** (`mba-business-analytics-ai`) | Analytics & AI | MBA | 24 mo | 4 / 12 | 6 / 6 | Yes / Yes / Online & Hybrid | ₹2,10,000 / $5,400 | 4 / 4 | 0/2 (Uni Inactive) | Sample / Demo | **PASS** |
| 5 | **MBA in Marketing and Brand Strategy** (`mba-marketing-brand-strategy`) | Marketing | MBA | 24 mo | 4 / 12 | 6 / 6 | Yes / Yes / Online & Hybrid | ₹1,65,000 / $4,300 | 4 / 6 | 2/2 Active | Sample / Demo | **PASS** |
| 6 | **MBA in Human Resource Management** (`mba-human-resource-management`) | Management | MBA | 24 mo | 4 / 12 | 6 / 6 | Yes / Yes / 100% Online | ₹1,45,000 / $3,900 | 4 / 4 | 2/2 Active | Sample / Demo | **PASS** |
| 7 | **PG Diploma in Financial Management** (`pg-diploma-financial-management`) | Finance | PG Diploma | 12 mo | 2 / 6 | 6 / 6 | Yes / Yes / 100% Online | ₹95,000 / $2,450 | 4 / 4 | 2/2 Active | Sample / Demo | **PASS** |
| 8 | **PG Diploma in Digital Marketing** (`pg-diploma-digital-marketing`) | Marketing | PG Diploma | 9 mo | 2 / 6 | 6 / 6 | Yes / Yes / 100% Online | ₹75,000 / $1,950 | 4 / 4 | 2/2 Active | Sample / Demo | **PASS** |
| 9 | **MBA in Information Technology Management** (`mba-information-technology-management`) | Technology | MBA | 24 mo | 4 / 12 | 6 / 6 | Yes / Yes / Online & Hybrid | ₹1,85,000 / $4,900 | 4 / 4 | 2/2 Active | Sample / Demo | **PASS** |
| 10 | **PG Diploma in Cloud and DevOps** (`pg-diploma-cloud-devops`) | Technology | PG Diploma | 12 mo | 2 / 6 | 6 / 6 | Yes / Yes / Online & Hybrid | ₹1,25,000 / $3,200 | 4 / 4 | 2/2 Active | Sample / Demo | **PASS** |
| 11 | **Bachelor's Degree in Global Business Operations** (`bba-global-business-operations`) | Business & Management | Bachelor's Degree | 36 mo | 6 / 18 | 4 / 4 | Yes / Yes / 100% Online | ₹1,35,000 / $3,600 | 4 / 4 | 1/1 Active | Sample / Demo | **PASS** |
| 12 | **Professional Certificate in Strategic Project Leadership** (`certificate-strategic-project-leadership`) | Business & Management | Professional Certificate | 6 mo | 2 / 4 | 4 / 4 | Yes / Yes / 100% Online | ₹48,000 / $1,280 | 4 / 4 | 1/1 Active | Sample / Demo | **PASS** |
| 13 | **B.Sc. in Computer Science & Cloud Systems** (`bsc-computer-science-cloud-systems`) | Technology & Computer Science | Bachelor's Degree | 36 mo | 6 / 18 | 4 / 4 | Yes / Yes / 100% Online | ₹1,48,000 / $3,947 | 4 / 4 | 1/1 Active | Sample / Demo | **PASS** |
| 14 | **Full-Stack Web Engineering Skill Track** (`short-course-full-stack-web-engineering`) | Technology & Computer Science | Short Course | 4 mo | 2 / 4 | 4 / 4 | Yes / Yes / 100% Online | ₹36,000 / $960 | 4 / 4 | 1/1 Active | Sample / Demo | **PASS** |
| 15 | **M.Sc. in Artificial Intelligence & Machine Learning** (`msc-artificial-intelligence-machine-learning`) | AI & Data Science | Master's Degree | 24 mo | 4 / 12 | 4 / 4 | Yes / Yes / 100% Online | ₹1,98,000 / $5,280 | 4 / 4 | 1/1 Active | Sample / Demo | **PASS** |
| 16 | **Professional Certificate in Applied Generative AI** (`certificate-applied-generative-ai`) | AI & Data Science | Professional Certificate | 6 mo | 2 / 4 | 4 / 4 | Yes / Yes / 100% Online | ₹52,000 / $1,387 | 4 / 4 | 1/1 Active | Sample / Demo | **PASS** |
| 17 | **B.Com. in Corporate Accounting & Auditing** (`bcom-corporate-accounting-auditing`) | Finance & Accounting | Bachelor's Degree | 36 mo | 6 / 18 | 4 / 4 | Yes / Yes / 100% Online | ₹1,28,000 / $3,413 | 4 / 4 | 1/1 Active | Sample / Demo | **PASS** |
| 18 | **PG Diploma in Investment & Risk Analysis** (`pg-diploma-investment-risk-analysis`) | Finance & Accounting | PG Diploma | 12 mo | 2 / 4 | 4 / 4 | Yes / Yes / 100% Online | ₹92,000 / $2,453 | 4 / 4 | 1/1 Active | Sample / Demo | **PASS** |
| 19 | **B.A. in Digital Media & Strategic Communication** (`ba-digital-media-strategic-communication`) | Marketing & Communication | Bachelor's Degree | 36 mo | 6 / 18 | 4 / 4 | Yes / Yes / 100% Online | ₹1,22,000 / $3,253 | 4 / 4 | 1/1 Active | Sample / Demo | **PASS** |
| 20 | **Performance Marketing & Growth Analytics Sprint** (`short-course-performance-marketing-analytics`) | Marketing & Communication | Short Course | 3 mo | 2 / 4 | 4 / 4 | Yes / Yes / 100% Online | ₹29,000 / $773 | 4 / 4 | 1/1 Active | Sample / Demo | **PASS** |
| 21 | **Diploma in UX/UI & Digital Product Design** (`diploma-ux-ui-product-design`) | Design & Creative Studies | Diploma | 12 mo | 2 / 4 | 4 / 4 | Yes / Yes / 100% Online | ₹84,000 / $2,240 | 4 / 4 | 1/1 Active | Sample / Demo | **PASS** |
| 22 | **Professional Certificate in Visual Brand & Motion Design** (`certificate-visual-brand-motion-design`) | Design & Creative Studies | Professional Certificate | 6 mo | 2 / 4 | 4 / 4 | Yes / Yes / 100% Online | ₹45,000 / $1,200 | 4 / 4 | 1/1 Active | Sample / Demo | **PASS** |
| 23 | **Bachelor's Degree in Industrial Automation & IoT** (`btech-industrial-automation-iot`) | Engineering & Technology | Bachelor's Degree | 36 mo | 6 / 18 | 4 / 4 | Yes / Yes / 100% Online | ₹1,56,000 / $4,160 | 4 / 4 | 1/1 Active | Sample / Demo | **PASS** |
| 24 | **M.Sc. in Renewable Energy Systems Engineering** (`msc-renewable-energy-systems-engineering`) | Engineering & Technology | Master's Degree | 24 mo | 4 / 12 | 4 / 4 | Yes / Yes / 100% Online | ₹1,75,000 / $4,667 | 4 / 4 | 1/1 Active | Sample / Demo | **PASS** |
| 25 | **B.Sc. in Healthcare Management & Clinical Informatics** (`bsc-healthcare-management-informatics`) | Healthcare & Life Sciences | Bachelor's Degree | 36 mo | 6 / 18 | 4 / 4 | Yes / Yes / 100% Online | ₹1,38,000 / $3,680 | 4 / 4 | 1/1 Active | Sample / Demo | **PASS** |
| 26 | **PG Diploma in Public Health & Epidemiology** (`pg-diploma-public-health-epidemiology`) | Healthcare & Life Sciences | PG Diploma | 12 mo | 2 / 4 | 4 / 4 | Yes / Yes / 100% Online | ₹89,000 / $2,373 | 4 / 4 | 1/1 Active | Sample / Demo | **PASS** |
| 27 | **Master of Education in Digital Pedagogy & Curriculum Design** (`med-digital-pedagogy-curriculum-design`) | Education & Teaching | Master's Degree | 24 mo | 4 / 12 | 4 / 4 | Yes / Yes / 100% Online | ₹1,42,000 / $3,787 | 4 / 4 | 1/1 Active | Sample / Demo | **PASS** |
| 28 | **Professional Certificate in Instructional Design & EdTech** (`certificate-instructional-design-edtech`) | Education & Teaching | Professional Certificate | 6 mo | 2 / 4 | 4 / 4 | Yes / Yes / 100% Online | ₹42,000 / $1,120 | 4 / 4 | 1/1 Active | Sample / Demo | **PASS** |
| 29 | **Master's Degree in Corporate & Technology Law** (`llm-corporate-technology-governance`) | Law & Professional Studies | Master's Degree | 24 mo | 4 / 12 | 4 / 4 | Yes / Yes / 100% Online | ₹1,68,000 / $4,480 | 4 / 4 | 1/1 Active | Sample / Demo | **PASS** |
| 30 | **Diploma in Corporate Compliance & Regulatory Affairs** (`diploma-compliance-regulatory-affairs`) | Law & Professional Studies | Diploma | 12 mo | 2 / 4 | 4 / 4 | Yes / Yes / 100% Online | ₹78,000 / $2,080 | 4 / 4 | 1/1 Active | Sample / Demo | **PASS** |

## 3. 20-Point Verification Checklist Applied Per Programme
1. Programme name (`courses.title`)
2. Academic field/category (`courses.field`)
3. Qualification level (`courses.level` / `programmes.level_type`)
4. Programme duration (`courses.duration_months`)
5. Semester/term count (`roadmap.length`)
6. Semester-wise curriculum (`roadmap[].sem`, `roadmap[].title`)
7. Subjects in each semester (`roadmap[].subjects[]` with code, title, explores, learn, matters)
8. Learning outcomes (`outcomes[]`)
9. Skills developed (`skillsDeveloped[]`)
10. Eligibility examples (`eligibility`)
11. Admission requirements (document & declaration rules in `AdmissionApplicationForm.jsx`)
12. Assessment methods (`assessmentMethod`)
13. Learning delivery mode (`100% Online` / `Online & Optional Hybrid`)
14. Programme fees (`course_pricing` INR, USD, GBP, EUR, AED)
15. Payment structure (total fee, semester-wise breakdown, simulated payment & EMI preview)
16. Career pathways (`careers[]`)
17. FAQs (`faqs[]`)
18. Sample intake information (`nextIntake` / `university_programme_offerings`)
19. Institution/offering availability (`GET /api/offerings.php`)
20. Sample-data disclaimer (`isSampleRecord` & visible UI notices)
