import { FIELD_META } from './programs';

/* ==================== 1. UNIVERSITIES & PARTNERS (/universities) ==================== */
export function buildUniversitiesList(courses = []) {
  const byUniversity = new Map();
  for (const course of courses) {
    const name = course.university || 'Partner Institution';
    if (!byUniversity.has(name)) {
      byUniversity.set(name, []);
    }
    byUniversity.get(name).push(course);
  }

  return Array.from(byUniversity.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, uniCourses]) => {
      const fields = [...new Set(uniCourses.map((c) => c.field).filter(Boolean))];
      const levels = [...new Set(uniCourses.map((c) => c.level).filter(Boolean))];
      const hasHybrid = uniCourses.some((c) => Boolean(c.hybrid));
      const monthsList = uniCourses.map((c) => Number(c.months) || 0).filter((m) => m > 0);
      const minMonths = monthsList.length ? Math.min(...monthsList) : 12;
      const maxMonths = monthsList.length ? Math.max(...monthsList) : 24;

      return {
        id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        name,
        monogram: name.trim().charAt(0).toUpperCase(),
        courses: uniCourses,
        courseCount: uniCourses.length,
        fields,
        levels,
        deliveryMode: hasHybrid ? 'Online & Optional Hybrid' : '100% Online',
        hasHybrid,
        durationLabel:
          minMonths === maxMonths ? `${minMonths} months` : `${minMonths}–${maxMonths} months`,
        statusBadge: 'Awaiting Confirmation · Sample Preview',
        catalogStatus: 'Verified Catalog Record',
        accreditationStatus: 'Awaiting Institutional Confirmation',
        overview: `Offers ${uniCourses.length} postgraduate ${
          uniCourses.length === 1 ? 'programme' : 'programmes'
        } in ${fields.join(' and ')} within our published catalog. Official statutory approvals, recognition IDs and physical campus details are awaiting confirmation rather than claimed.`,
      };
    });
}

export function buildCareerPathways(courses = []) {
  return Object.entries(FIELD_META)
    .map(([field, meta]) => ({
      field,
      whoFor: meta.whoFor,
      roles: meta.jobs,
      skills: meta.learn,
      courses: courses.filter((p) => p.field === field),
    }))
    .filter((pathway) => pathway.courses.length > 0);
}

export const UNIVERSITIES_CONTENT = {
  eyebrow: 'Academic Partners',
  title: 'Partner universities & specialist institutions',
  lead: 'Explore the institutions listed across our current MBA and Postgraduate Diploma catalog, inspect their learning formats, and view each associated programme.',
  disclaimer:
    'Note: Institution names and descriptions below match our sample frontend catalog. Formal institutional charters, recognition records and campus locations are pending owner confirmation.',
  modelCards: [
    {
      title: 'Shared academic delivery',
      desc: 'Partner institutions define academic requirements and curriculum progression, while digital learning runs through LearnSpace live classes and recorded sessions.',
    },
    {
      title: 'Clear format disclosures',
      desc: 'Every listed institution clearly distinguishes 100% online tracks from programmes offering optional weekend or orientation campus sessions.',
    },
    {
      title: 'Unified admissions guidance',
      desc: 'Applicants browse programmes by specialization or university in one place and submit documents through a consistent online admissions workflow.',
    },
  ],
  benefits: [
    {
      title: 'Working-professional scheduling',
      desc: 'Weekend and evening live instruction paired with on-demand lecture playback keeps study predictable alongside full-time work.',
    },
    {
      title: 'Applied domain projects',
      desc: 'Course outlines incorporate structured quantitative labs, case critiques and culminating capstone projects aligned to each field.',
    },
    {
      title: 'Transparent fee schedules',
      desc: 'Published market fees and 0% instalment previews are grouped consistently across each university programme.',
    },
    {
      title: 'Single admissions & enquiry support',
      desc: 'Reach our admissions advisors with questions comparing institutions, formats and eligibility criteria before applying.',
    },
  ],
  howItWorks: [
    {
      step: '01',
      title: 'Programme Governance',
      desc: 'Partner university academic boards confirm curriculum outlines, assessment rules and degree eligibility.',
    },
    {
      step: '02',
      title: 'Joint Digital Classroom',
      desc: 'Learners attend scheduled live online sessions and revisit structured study materials on LearnSpace.',
    },
    {
      step: '03',
      title: 'Hybrid Touchpoints (Where Listed)',
      desc: 'Select programmes include optional campus workshops or orientation clinics clearly marked on course pages.',
    },
    {
      step: '04',
      title: 'Assessment & Qualification',
      desc: 'Graduates completing approved coursework and capstones receive the qualification awarded by the respective university.',
    },
  ],
  faqs: [
    {
      question: 'Are these partner university accreditations verified yet?',
      answer:
        'Not in this demonstration stage. Current university profiles reflect our sample frontend catalog; official statutory approvals, recognition IDs and campus details will be added once confirmed by the project owner.',
    },
    {
      question: 'Can I filter courses by a specific partner institution?',
      answer:
        'Yes. You can filter by institution directly on this page or open the full Course Directory to combine University, Specialization, Degree Type and Fee filters.',
    },
    {
      question: 'Do all partner universities require campus visits?',
      answer:
        'No. Programmes labelled 100% Online run completely remotely, while Hybrid tracks offer optional campus touchpoints alongside online classes.',
    },
    {
      question: 'How do I verify an institution’s degree recognition?',
      answer:
        'See our Degree Validity overview or contact our admissions team before applying so an advisor can share institution-specific statutory documentation once published.',
    },
  ],
};

/* ==================== 2. SCHOLARSHIPS & FINANCIAL AID (/scholarships) ==================== */
export const SCHOLARSHIPS_CONTENT = {
  eyebrow: 'Financial Support Overview',
  title: 'Scholarships, fee grants & monthly payment plans',
  lead: 'Understand the types of financial assistance and instalment options planned across SkillsPath programmes, along with what still requires institutional confirmation.',
  notice:
    'Important Notice: Fee footnote references (such as up to 15% merit or women-in-leadership grants) are sample placeholders only. Scholarship availability, exact award percentages, deadlines and eligibility rules are NOT yet guaranteed and remain subject to institutional confirmation.',
  categories: [
    {
      id: 'merit',
      title: 'Merit-Based Fee Waiver',
      status: 'Subject to institutional confirmation',
      confirmed: false,
      summary:
        'Intended for applicants demonstrating strong undergraduate academic performance or standout professional achievements.',
      details:
        'Sample notes reference merit grants of up to 15% on tuition; exact percentage brackets, GPA cut-offs and cohort quotas have not yet been confirmed by partner institutions.',
      criteria: [
        'Verified undergraduate degree transcripts',
        'Academic or professional statement of purpose',
        'Seat availability within the cohort grant allocation (TBC)',
      ],
    },
    {
      id: 'women',
      title: 'Women in Leadership Grant',
      status: 'Subject to institutional confirmation',
      confirmed: false,
      summary:
        'Designed to widen representation of women professionals stepping into senior management, finance and technology leadership tracks.',
      details:
        'Award levels, participating programmes and renewal conditions are currently awaiting partner university sign-off before opening.',
      criteria: [
        'Eligible MBA or Postgraduate Diploma admission application',
        'Leadership narrative or employer recommendation (TBC)',
        'Written confirmation prior to tuition invoice settlement',
      ],
    },
    {
      id: 'need',
      title: 'Need-Based Financial Assistance',
      status: 'Subject to institutional confirmation',
      confirmed: false,
      summary:
        'Evaluates household income constraints or financial hardship on a case-by-case review where supported by partner policies.',
      details:
        'Income thresholds, required financial affidavits and review timelines will be published here once confirmed.',
      criteria: [
        'Supporting household income or financial hardship documentation (TBC)',
        'Completed admission application',
        'Financial committee review',
      ],
    },
    {
      id: 'institutional',
      title: 'Corporate & Alumni Support',
      status: 'Pending partner rules',
      confirmed: false,
      summary:
        'Potential fee support for employer-sponsored learners or returning alumni of partner institutions.',
      details:
        'Employer sponsorship letters, billing invoices and partner-institution discounts depend on each university agreement.',
      criteria: [
        'Employer sponsorship letter or official alumni verification ID',
        'Approval prior to first term fee payment',
      ],
    },
    {
      id: 'emi',
      title: '0% Interest Monthly Instalments',
      status: 'Preview available on Fees page',
      confirmed: true,
      summary:
        'Divide published programme tuition across 6, 12, 18 or 24 equal monthly payments with zero interest shown in our estimator.',
      details:
        'Actual financing provider partners, processing checks and eligibility depend on your market/country and final backend payment integration.',
      criteria: [
        'Available to preview across all 9 supported market currencies on the Fees page',
        'Monthly breakdown calculated transparently before checkout',
      ],
    },
  ],
  steps: [
    {
      step: '01',
      title: 'Choose Programme & Check Fees',
      desc: 'Select your target MBA or PG Diploma and review market-specific tuition on the Fees calculator.',
    },
    {
      step: '02',
      title: 'Confirm Grant Availability',
      desc: 'Contact an admissions advisor to confirm whether scholarships or fee waivers apply to your chosen intake.',
    },
    {
      step: '03',
      title: 'Submit Application & Records',
      desc: 'Upload academic transcripts, ID proof and any grant-specific supporting statements during admissions.',
    },
    {
      step: '04',
      title: 'Receive Fee Summary',
      desc: 'Any approved adjustment appears clearly on your official admission & payment schedule before you pay.',
    },
  ],
  documents: [
    'Consolidated undergraduate transcripts and degree certificate',
    'Valid government-issued photo identification',
    'Updated CV / work experience summary (where applicable)',
    'Scholarship statement or sponsorship letter (if applying for an institutional grant)',
    'Financial supporting records (only if applying for need-based review once confirmed)',
  ],
  limitations: [
    'Grant availability varies by partner institution and cohort intake; no award is automatic or guaranteed.',
    'Scholarships, if offered by an institution, cannot typically be combined unless explicitly stated.',
    'Wait for written institutional fee confirmation before assuming a tuition reduction applies.',
    'Do not submit sensitive banking or tax files through unverified public preview forms.',
  ],
  faqs: [
    {
      question: 'Are scholarships automatically applied when I register?',
      answer:
        'No. Scholarship categories listed on this page are subject to partner institutional confirmation and individual review. No automatic discount is guaranteed.',
    },
    {
      question: 'Does the 15% merit grant apply to every course?',
      answer:
        'The 15% figure mentioned in our sample fees footnote is an illustrative benchmark only. Actual eligibility, cap amounts and eligible programmes must be confirmed for your cohort.',
    },
    {
      question: 'Can I preview monthly 0% EMI amounts right now?',
      answer:
        'Yes. Open our Fees & Country Pricing page to preview monthly instalment estimates across all published programmes and 9 supported markets.',
    },
    {
      question: 'When should I ask about financial aid?',
      answer:
        'Speak with an admissions advisor before paying tuition so you receive accurate information about current cohort availability and required documentation.',
    },
  ],
};

/* ==================== 3. CAREERS & CAREER SUPPORT (/careers) ==================== */
export const CAREERS_CONTENT = {
  eyebrow: 'Career Development & Readiness',
  title: 'Practical career support built alongside your study',
  lead: 'SkillsPath focuses on equipping working professionals and graduates with demonstrable portfolios, structured case communication and career planning tools—without overstated promises.',
  honestyNotice:
    'Transparency Guarantee: SkillsPath provides educational career preparation (clinics, portfolio guidance and interview practice). No job guarantee, minimum salary figure, placement percentage or external hiring-partner claim is made on this site.',
  approachCards: [
    {
      title: 'Portfolio-first coursework',
      desc: 'Semesters conclude with applied projects and capstones designed so learners graduate with structured work samples rather than exams alone.',
    },
    {
      title: 'Executive communication practice',
      desc: 'Present recommendations, pricing trade-offs and analytics findings clearly in panel-style critiques and case briefings.',
    },
    {
      title: 'Designed for working professionals',
      desc: 'Support resources align with both internal promotions and structured cross-functional transitions.',
    },
  ],
  services: [
    {
      id: 'resume',
      title: 'Resume & CV Review',
      desc: 'Guided frameworks for translating postgraduate projects, technical tools and leadership impact into clear, concise CV bullet points.',
      tag: 'Core readiness',
    },
    {
      id: 'portfolio',
      title: 'Portfolio Development Clinics',
      desc: 'Turn semester labs, quantitative case studies and your final capstone launch plan into an organised project portfolio.',
      tag: 'Applied showcase',
    },
    {
      id: 'interview',
      title: 'Interview Preparation Clinics',
      desc: 'Structured readiness clinics in Semester 4 helping you rehearse concise case reasoning and answers about your project work.',
      tag: 'Panel & mock prep',
    },
    {
      id: 'communication',
      title: 'Professional & Executive Communication',
      desc: 'Sharpen boardroom storytelling, stakeholder alignment memos and executive briefing delivery across functional teams.',
      tag: 'Leadership skill',
    },
    {
      id: 'planning',
      title: 'Personal Career Pathway Planning',
      desc: 'Map target job families, skill gaps and elective focus areas aligned to your prior experience and MBA or Diploma track.',
      tag: 'Guided focus',
    },
    {
      id: 'mentoring',
      title: 'Practitioner & Mentor Feedback',
      desc: 'Receive structured project and proposal critiques from faculty and industry reviewers before capstone panels.',
      tag: 'Review cycles',
    },
    {
      id: 'networking',
      title: 'Cohort & Hybrid Peer Networking',
      desc: 'Connect with fellow working professionals through live breakout discussions and optional campus orientation or weekend clinics.',
      tag: 'Community',
    },
  ],
  industryLearning: [
    'Real business case teardowns across D2C, B2B, fintech, cloud infrastructure and enterprise operations.',
    'Pre-capstone proposals reviewed against realistic operational constraints, risk governance and budget logic.',
    'Applied quantitative labs focused on evidence-backed decision analysis instead of purely abstract theory.',
  ],
  pathways: [],
  faqs: [
    {
      question: 'Does SkillsPath guarantee job placements or minimum salary packages?',
      answer:
        'No. We intentionally avoid invented placement rates, guaranteed job claims or unverified salary figures. Our focus is academic mastery, applied portfolio evidence and interview readiness.',
    },
    {
      question: 'Are career clinics included across both MBA and PG Diploma tracks?',
      answer:
        'Every programme emphasises applied capstone or project work, while Semester 4 of MBA tracks explicitly includes formal portfolio and interview readiness clinics.',
    },
    {
      question: 'How does industry mentorship work?',
      answer:
        'Where scheduled in the programme outline, practitioners and mentors review capstone proposals or pitches to sharpen practical rigour. Specific mentor names remain pending institutional publication.',
    },
    {
      question: 'Can I explore target roles before choosing an MBA or PG Diploma?',
      answer:
        'Yes. Review the Career Pathways by Programme section above or reach an advisor through our Contact page to compare tracks.',
    },
  ],
};

/* ==================== 4. RESOURCES & DOWNLOADS (/resources) ==================== */
export const RESOURCES_CATEGORIES = [
  'All',
  'MBA Programme Guides',
  'PG Diploma Guides',
  'Admission & Eligibility',
  'Fees & Financial Planning',
  'Curriculum & Syllabus',
  'Learner Preparation',
];

export const RESOURCES_ITEMS = [
  {
    id: 'res-mba-catalog',
    category: 'MBA Programme Guides',
    title: 'Master of Business Administration (MBA) Tracks Overview',
    desc: 'Compare all 6 two-year MBA specialisations across Management, Finance, Analytics & AI, Marketing and Technology.',
    availability: 'Interactive guide ready',
    statusType: 'live',
    actionLabel: 'Browse MBA tracks',
    href: '/courses?degree=MBA',
  },
  {
    id: 'res-diploma-catalog',
    category: 'PG Diploma Guides',
    title: 'Postgraduate Diploma (9–12 Month) Tracks Guide',
    desc: 'Inspect focused PG Diploma pathways in Data Analytics, Cloud & DevOps, Financial Management and Digital Marketing.',
    availability: 'Interactive guide ready',
    statusType: 'live',
    actionLabel: 'Browse PG Diplomas',
    href: '/courses?degree=Diploma',
  },
  {
    id: 'res-admissions-guide',
    category: 'Admission & Eligibility',
    title: '4-Step University Admissions Guide & Checklist',
    desc: 'Walk through online registration, transcript preparation, review stages and onboarding milestones.',
    availability: 'Interactive guide ready',
    statusType: 'live',
    actionLabel: 'Open Admissions Guide',
    href: '/admissions',
  },
  {
    id: 'res-eligibility-matrix',
    category: 'Admission & Eligibility',
    title: 'Programme Eligibility Criteria Matrix',
    desc: 'Check degree percentage expectations and recommended work experience by MBA or Diploma specialization.',
    availability: 'Live reference',
    statusType: 'live',
    actionLabel: 'View Eligibility Criteria',
    href: '/eligibility',
  },
  {
    id: 'res-fees-planner',
    category: 'Fees & Financial Planning',
    title: 'Multi-Country Tuition & 0% EMI Estimator',
    desc: 'Compare transparent fees across 9 supported currencies and test 6–24 month zero-interest payment splits.',
    availability: 'Interactive calculator',
    statusType: 'live',
    actionLabel: 'Open Fee Estimator',
    href: '/fees',
  },
  {
    id: 'res-scholarships-guide',
    category: 'Fees & Financial Planning',
    title: 'Scholarships & Financial Assistance Conditions Note',
    desc: 'Review planned grant categories, documentation expectations and confirmation rules.',
    availability: 'Live guide',
    statusType: 'live',
    actionLabel: 'View Scholarships Info',
    href: '/scholarships',
  },
  {
    id: 'res-curriculum-explorer',
    category: 'Curriculum & Syllabus',
    title: 'Interactive Programme & Semester Outline Explorer',
    desc: 'Inspect Year 1 foundations, Year 2 electives and detailed semester modules across tracks.',
    availability: 'Interactive outline',
    statusType: 'live',
    actionLabel: 'Open Curriculum Overview',
    href: '/program#curriculum',
  },
  {
    id: 'res-syllabus-pdfs',
    category: 'Curriculum & Syllabus',
    title: 'Official Course Brochure & Detailed Syllabus PDFs',
    desc: 'Downloadable institutional PDF brochures, exact credit weights and contact-hour tables supplied by partner universities.',
    availability: 'Pending PDF files',
    statusType: 'pending',
    actionLabel: 'Request via Advisor',
    href: '/contact?subject=Detailed+Syllabus+%26+Brochure+Request#apply',
  },
  {
    id: 'res-career-guide',
    category: 'Learner Preparation',
    title: 'Portfolio, Interview Prep & Hybrid Study Handbook',
    desc: 'Understand 8–10 hour weekly study planning, LearnSpace recordings and Semester 4 career readiness clinics.',
    availability: 'Live guide',
    statusType: 'live',
    actionLabel: 'Explore Career Support',
    href: '/careers',
  },
  {
    id: 'res-degree-validity',
    category: 'Learner Preparation',
    title: 'Degree Recognition & Credential Verification Briefing',
    desc: 'See how digital certificates work and check current status of the online verification registry.',
    availability: 'Live briefing',
    statusType: 'live',
    actionLabel: 'View Verification Info',
    href: '/verify',
  },
];

export const RESOURCES_CONTENT = {
  eyebrow: 'Resource Library',
  title: 'Guides, checklists & planning tools',
  lead: 'Browse structured admission, eligibility, fee planning and programme outlines in one place. Resources without verified PDF files are clearly marked pending rather than replaced with fake downloads.',
  faqs: [
    {
      question: 'Why are downloadable syllabus PDFs marked "Pending PDF files"?',
      answer:
        'Official partner-approved PDF brochures have not yet been supplied to the repository. Rather than generating fake documents, we clearly disclose pending files and let prospective learners request official outlines directly through an advisor.',
    },
    {
      question: 'Can I preview programme curriculum details online right now?',
      answer:
        'Yes. Every course on /courses/:courseId and our Program Overview (/program) provides structured semester outlines, outcomes and practice modules.',
    },
    {
      question: 'Where do I estimate tuition in my local currency?',
      answer:
        'Use the Multi-Country Tuition & 0% EMI Estimator on /fees to inspect static market fees for India, US, UK, UAE, EU, Singapore, Australia and Canada.',
    },
  ],
};

/* ==================== 5. CERTIFICATE VERIFICATION (/verify) ==================== */
export const VERIFY_CONTENT = {
  eyebrow: 'Credential Registry',
  title: 'Verify a SkillsPath certificate or degree',
  lead: 'Check credential format requirements and learn how employer and university verification works across partner programmes.',
  serviceNoticeTitle: 'Verification API Pending Backend Connection',
  serviceNoticeBody:
    'Live database lookup is not yet active on this frontend preview because the PHP REST API and MySQL/PDO credential registry have not been connected. This form validates Certificate ID format locally and never fabricates fake verified or rejected records.',
  acceptedFormatHint: 'Expected format: SP-XXXX or SP-YYYY-XXXX (e.g., SP-0000 or SP-2026-1042)',
  requiredInfo: [
    'Unique Certificate / Verification ID printed at the bottom of the credential (e.g. SP-0000)',
    'Matching learner full name and graduating programme as shown on the transcript',
    'Issuing partner institution name and year of completion',
  ],
  processSteps: [
    {
      step: '01',
      title: 'Enter Verification ID',
      desc: 'Type the alphanumeric reference printed on the digital certificate or academic transcript.',
    },
    {
      step: '02',
      title: 'Client Format Check',
      desc: 'Immediate check confirms the ID is non-empty and follows SkillsPath reference formatting.',
    },
    {
      step: '03',
      title: 'Registry Lookup (Planned PHP API)',
      desc: 'Once connected, queries will execute against GET /api/verify.php using prepared MySQL PDO lookups.',
    },
    {
      step: '04',
      title: 'Manual Admissions Confirmation',
      desc: 'Until live lookup is active, employers and institutions can request manual confirmation through our Contact page.',
    },
  ],
  faqs: [
    {
      question: 'Why does submitting an ID not return a student name right now?',
      answer:
        'No live MySQL credential table or PHP verification endpoint is connected yet in this frontend build. To maintain strict academic integrity, we refuse to display fake verified graduates or mock registry records.',
    },
    {
      question: 'What Certificate ID format should employers enter?',
      answer:
        'Credentials use an alphanumeric SkillsPath ID starting with SP- (for example SP-0000 or SP-2026-1042) with letters, numbers and hyphens only.',
    },
    {
      question: 'How can an employer verify a graduate today while backend integration is pending?',
      answer:
        'Use the "Request Verification Assistance" link below to submit the credential reference through our Contact page for manual admissions verification.',
    },
    {
      question: 'Do online MBA and PG Diploma credentials include verification IDs?',
      answer:
        'Yes. As shown in our Degree Validity sample preview (/degree), issued credentials are designed to carry a unique verification code linked to partner university graduation records.',
    },
  ],
};
