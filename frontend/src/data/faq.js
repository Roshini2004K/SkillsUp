// Centralized FAQ data for SkillsPath University.
// ADMISSIONS_FAQ powers HomePage & AdmissionsSection compact list.
// PUBLIC_FAQ_ITEMS powers /faq across all core public categories.

export const ADMISSIONS_FAQ = {
  heading: 'Common questions',
  note: 'Sample answers — final academic and institutional rules await partner university confirmation.',
  items: [
    {
      question: 'What is hybrid learning?',
      answer:
        'Hybrid learning combines live and recorded online classes on LearnSpace with optional in-person campus sessions for orientation, faculty workshops, and group assessments.',
    },
    {
      question: 'How often do I need to visit campus?',
      answer:
        'Programmes marked Online require zero campus visits. Hybrid-option tracks schedule optional weekend or term-start clinics without mandating full-time campus residency.',
    },
    {
      question: 'Can I pay the fee in instalments?',
      answer:
        'Our Fees page previews 0% monthly instalment splits across 6, 12, 18, or 24 months. Final financing partners and schedule terms are confirmed during admission.',
    },
    {
      question: 'What if I do not have all my documents yet?',
      answer:
        'You can explore tracks and prepare your application details right away, while submitting pending transcripts or degree certificates ahead of official cohort review deadlines.',
    },
  ],
};

export const PUBLIC_FAQ_CATEGORIES = [
  'All',
  'Programmes & Curriculum',
  'Eligibility & Admissions',
  'Fees & Scholarships',
  'Learning Format',
  'Certificates & Universities',
  'Career Support',
];

export const PUBLIC_FAQ_ITEMS = [
  {
    category: 'Programmes & Curriculum',
    question: 'What types of qualifications does SkillsUp list?',
    answer:
      'SkillsUp lists 6 two-year MBA programmes (24 months across 4 semesters) and 4 Postgraduate Diploma tracks (9–12 months across 2 semesters) spanning Management, Finance, Analytics & AI, Marketing, and Technology.',
  },
  {
    category: 'Programmes & Curriculum',
    question: 'Are exact credit counts, live hours and assessment weights finalised?',
    answer:
      'Not yet. Subject outlines describe core topics, learning aims and capstone practice clearly, while final credit splits, weekly contact hours and examination weightage await confirmation from partner institutions.',
  },
  {
    category: 'Eligibility & Admissions',
    question: 'What is the typical eligibility for MBA and PG Diploma programmes?',
    answer:
      "Most tracks look for a recognised Bachelor's degree in any discipline, with some executive MBA or technical tracks preferring prior work experience or quantitative/technical familiarity. Final cut-off percentages await confirmation by each partner university.",
  },
  {
    category: 'Eligibility & Admissions',
    question: 'What are the steps in the admissions process?',
    answer:
      'Admission progresses through seven clear stages: 1) Programme selection, 2) Eligibility check, 3) Enquiry or online application, 4) Document submission, 5) Committee review, 6) Admission confirmation, and 7) Tuition payment & LearnSpace onboarding. Live backend application approval is pending PHP/MySQL integration.',
  },
  {
    category: 'Fees & Scholarships',
    question: 'How does country-based tuition pricing work?',
    answer:
      'Each supported market (India, US, UK, UAE, EU, Singapore, Australia, Canada and International USD) has an independent static sample tuition schedule rather than arbitrary live currency conversion.',
  },
  {
    category: 'Fees & Scholarships',
    question: 'Are merit grants, women-in-leadership waivers or 0% EMI guaranteed?',
    answer:
      'No. Grant categories shown on our Scholarships page (such as sample merit benchmarks) and third-party financing options require formal institutional and lender confirmation for your cohort.',
  },
  {
    category: 'Learning Format',
    question: 'Is hybrid campus attendance compulsory?',
    answer:
      'No compulsory campus residency is required. Programmes listed as 100% Online run fully remotely, while Hybrid tracks offer optional weekend workshops or orientation touchpoints.',
  },
  {
    category: 'Learning Format',
    question: 'What happens if I miss a live evening or weekend lecture?',
    answer:
      'Live sessions on LearnSpace are accompanied by on-demand lecture recordings so working professionals can review modules flexibly around shift or travel calendars.',
  },
  {
    category: 'Certificates & Universities',
    question: 'Are the listed partner universities accredited and verified?',
    answer:
      'Institution names, accreditation status and campus addresses in this build are currently sample catalog previews awaiting partner verification. Official recognition details will appear once confirmed.',
  },
  {
    category: 'Certificates & Universities',
    question: 'How does employer Certificate Verification work on /verify?',
    answer:
      'Our Verification page checks SkillsPath Certificate ID formatting locally today and explains how employers can request manual admissions confirmation until the live PHP/MySQL lookup API (GET /api/verify.php) connects.',
  },
  {
    category: 'Career Support',
    question: 'Does SkillsUp promise job placements or specific salary outcomes?',
    answer:
      'No. We provide educational career support—resume frameworks, portfolio development, mock interview readiness clinics and practitioner critiques—without claiming guaranteed placements or invented salary statistics.',
  },
];
