// Product-aligned Explore page content for SkillsPath (/program).
// Strictly reflects 100% online university programmes across all qualification levels
// and academic disciplines, without Smart Campus, hybrid learning, EMI, or scholarship promises.

export const EXPLORE_HERO = {
  eyebrow: 'Explore SkillsPath · 100% Online University Programmes',
  title: 'Discover the Learning Path That Moves You Forward.',
  subtitle:
    'Explore 100% online university programmes across academic disciplines and qualification levels. Compare your options, understand admission requirements and take your next step with confidence.',
  primaryCta: { label: 'Browse All Programmes', href: '/courses' },
  secondaryCta: { label: 'Admissions Guide', href: '/admissions' },
};

export const LEVEL_DESCRIPTIONS = {
  UG: {
    title: "Undergraduate & Bachelor's Degrees",
    includedLabels: "Undergraduate · Bachelor's Degree",
    summary:
      'Multi-year foundational degree pathways designed for learners beginning or formalising their undergraduate academic journey online.',
    highlight: 'Foundational degree pathways',
  },
  PG: {
    title: "Postgraduate, Master's & PG Diplomas",
    includedLabels: "Postgraduate · Master's Degree · PG Diploma · MBA",
    summary:
      'Advanced master’s degrees, specialist postgraduate diplomas, and management programmes built for deeper domain mastery.',
    highlight: 'Advanced postgraduate study',
  },
  Diploma: {
    title: 'Diploma Programmes',
    includedLabels: 'Diploma',
    summary:
      'Focused, practical diploma tracks that build structured, applied capability in a shorter timeframe.',
    highlight: 'Applied skill-building credentials',
  },
  Certificate: {
    title: 'Certificates & Short Courses',
    includedLabels: 'Professional Certificate · Short Course',
    summary:
      'Targeted, shorter-duration programmes for focused upskilling across technical, analytical, creative, and management areas.',
    highlight: 'Focused shorter-duration study',
  },
  Doctoral: {
    title: 'Doctoral Programmes',
    includedLabels: 'Doctoral',
    summary:
      'Research-oriented advanced academic pathways for scholars and senior practitioners.',
    highlight: 'Advanced research & scholarship',
  },
  Integrated: {
    title: 'Integrated Programmes',
    includedLabels: 'Integrated',
    summary:
      'Combined multi-stage academic pathways connecting foundational and advanced study.',
    highlight: 'Continuous multi-stage progression',
  },
};

export const EXPLORE_CURRICULUM_INFO = {
  eyebrow: 'Curriculum & Academic Structure',
  title: 'Programme-specific academic details',
  summary:
    'SkillsPath spans multiple qualification levels and academic disciplines, so curriculum structure varies by programme and offering institution. Rather than displaying a generic syllabus, programme-specific academic details, subject outlines, and eligibility criteria can be reviewed directly on each individual programme page.',
  ctaLabel: 'Explore Individual Programmes',
  ctaHref: '/courses',
};

export const ADMISSION_JOURNEY_STEPS = [
  {
    id: 'discover',
    step: '01',
    title: 'Discover programmes',
    description:
      'Browse 100% online programmes across academic fields, qualification levels, durations, and offering institutions.',
    linkLabel: 'Browse Catalogue',
    linkHref: '/courses',
  },
  {
    id: 'eligibility',
    step: '02',
    title: 'Review eligibility',
    description:
      'Check minimum academic qualifications, prerequisite criteria, and programme-specific admission requirements before applying.',
    linkLabel: 'Eligibility Guide',
    linkHref: '/eligibility',
  },
  {
    id: 'apply',
    step: '03',
    title: 'Apply online',
    description:
      'Sign in to your SkillsPath account, select your preferred programme offering, and complete your online application.',
    linkLabel: 'Start Application',
    linkHref: '/admissions',
  },
  {
    id: 'documents',
    step: '04',
    title: 'Submit required documents',
    description:
      'Upload academic transcripts, identity verification, and any programme-specific supporting records securely in your portal.',
    linkLabel: 'Student Portal',
    linkHref: '/student',
  },
  {
    id: 'payment',
    step: '05',
    title: 'Complete applicable payment',
    description:
      'Once your application is reviewed and approved for payment, complete the published tuition fee in the supported currency.',
    linkLabel: 'View Tuition & Fees',
    linkHref: '/fees',
  },
  {
    id: 'verification',
    step: '06',
    title: 'Payment verification and enrolment confirmation',
    description:
      'Submitted payments undergo verification before your enrolment is officially confirmed and recorded.',
    linkLabel: 'Read Admissions Guide',
    linkHref: '/admissions',
  },
  {
    id: 'my-learning',
    step: '07',
    title: 'Access My Learning',
    description:
      'After successful payment verification and confirmed enrolment, your 100% online My Learning workspace is unlocked.',
    linkLabel: 'My Learning Overview',
    linkHref: '/stories',
  },
];

export const EXPLORE_TRUST_PILLARS = [
  {
    id: 'learning-experience',
    title: '100% Online Learning Experience',
    description:
      'Explore how SkillsPath structures programme discovery, guided admissions, and online learning without campus attendance.',
    href: '/stories',
    linkLabel: 'Explore Learner Experience',
  },
  {
    id: 'credential-verification',
    title: 'Certificate Verification',
    description:
      'Understand how SkillsPath structures credential IDs and certificate verification status.',
    href: '/verify',
    linkLabel: 'Visit Verification Portal',
  },
  {
    id: 'clear-answers',
    title: 'Platform & Admissions FAQs',
    description:
      'Find straightforward answers on qualification levels, eligibility, applications, payments, and My Learning access.',
    href: '/faq',
    linkLabel: 'Read FAQs',
  },
];

export const EXPLORE_CLOSING_CTA = {
  eyebrow: 'Take Your Next Step',
  title: 'Ready to compare 100% online university programmes?',
  subtitle:
    'Filter by academic field, qualification level, or institution, and review programme-specific requirements and tuition with clarity.',
  primaryCta: { label: 'Explore All Programmes', href: '/courses' },
  secondaryCta: { label: 'Contact Support', href: '/contact' },
};
