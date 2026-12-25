// Editable content arrays for <AdmissionsSection />.
// Update step copy, banner colours, hybrid cards, timeline dates, or eligibility cards here.
// FAQ items are imported from the centralized /src/data/faq.js module.

export { ADMISSIONS_FAQ } from './faq';

export const ADMISSIONS_HEADER = {
  eyebrow: 'ADMISSIONS',
  heading: 'Start Your Application in Four Steps',
  subtext:
    'Follow the SkillsPath admission workflow from programme selection and document submission to payment verification and online learning access.',
  badges: [
    { label: 'University programmes', tone: 'open' },
    { label: 'Online delivery', tone: 'default' },
    { label: 'Document verification', tone: 'default' },
    { label: 'Full payment & EMI options', tone: 'default' },
  ],
};

export const ADMISSIONS_STEPS = [
  {
    step: 1,
    tabTitle: 'EXPLORE',
    title: 'Explore a Programme',
    lead: 'Find a university programme that matches your interests.',
    bullets: [
      'Compare programmes across academic fields, qualifications, and universities',
      'Review semester structure, duration, and published programme fees',
      'Shortlist programmes that align with your academic or career goals',
    ],
    tip: 'use Programme Finder to compare qualification levels and durations.',
    screen: 'register',
    theme: {
      bg: 'linear-gradient(145deg, #4CE695 0%, #24CA75 100%)',
      tabBg: '#4CE695',
      ink: '#042A17',
      accent: '#046E3A',
      pillBg: 'rgba(4, 42, 23, 0.12)',
      tipBg: 'rgba(255, 255, 255, 0.65)',
      tipBorder: 'rgba(4, 110, 58, 0.28)',
      tipInk: '#042A17',
      trackBg: 'rgba(4, 42, 23, 0.18)',
    },
  },
  {
    step: 2,
    tabTitle: 'APPLY',
    title: 'Check Eligibility and Apply',
    lead: 'Review requirements and submit the necessary application details and documents.',
    bullets: [
      'Confirm academic eligibility criteria for your chosen university offering',
      'Complete personal, educational, and contact details (with draft saving)',
      'Upload required academic transcripts and identity documents',
    ],
    tip: 'ensure document scans are clear before submitting for review.',
    screen: 'upload',
    theme: {
      bg: 'linear-gradient(145deg, #B494FF 0%, #9466FF 100%)',
      tabBg: '#B494FF',
      ink: '#1C0D47',
      accent: '#4C1D95',
      pillBg: 'rgba(28, 13, 71, 0.12)',
      tipBg: 'rgba(255, 255, 255, 0.62)',
      tipBorder: 'rgba(76, 29, 149, 0.25)',
      tipInk: '#1C0D47',
      trackBg: 'rgba(28, 13, 71, 0.18)',
    },
  },
  {
    step: 3,
    tabTitle: 'PAY',
    title: 'Complete Admission and Payment',
    lead: 'Follow the applicable admission process and complete payment through the available options.',
    bullets: [
      'Receive admission review confirmation for your submitted application',
      'Complete tuition payment via full payment or available EMI options',
      'Receive an official payment receipt and enrolment confirmation',
    ],
    tip: 'payment is enabled only after your application passes admission review.',
    screen: 'payment',
    theme: {
      bg: 'linear-gradient(145deg, #FF8AB4 0%, #F75990 100%)',
      tabBg: '#FF8AB4',
      ink: '#3D0720',
      accent: '#9D174D',
      pillBg: 'rgba(61, 7, 32, 0.12)',
      tipBg: 'rgba(255, 255, 255, 0.62)',
      tipBorder: 'rgba(157, 23, 77, 0.25)',
      tipInk: '#3D0720',
      trackBg: 'rgba(61, 7, 32, 0.18)',
    },
  },
  {
    step: 4,
    tabTitle: 'LEARN',
    title: 'Begin Your Online Learning',
    lead: 'Access the learning platform after admission and payment confirmation, according to programme arrangements.',
    bullets: [
      'Access your confirmed programme inside the SkillsPath dashboard',
      'Study semester-wise materials, recorded resources, and scheduled sessions',
      'Complete assessments and track your academic progress',
    ],
    tip: 'track every admission and learning milestone in your candidate portal.',
    screen: 'welcome',
    theme: {
      bg: 'linear-gradient(145deg, #1E1654 0%, #120D36 100%)',
      tabBg: '#1E1654',
      ink: '#FFFFFF',
      accent: '#FF8A2B',
      pillBg: 'rgba(255, 255, 255, 0.16)',
      tipBg: 'rgba(255, 138, 43, 0.22)',
      tipBorder: 'rgba(255, 138, 43, 0.5)',
      tipInk: '#FFD9B8',
      trackBg: 'rgba(255, 255, 255, 0.22)',
      dark: true,
    },
  },
];

export const HYBRID_SECTION = {
  heading: 'A Flexible Way to Learn Online',
  subtext:
    'Review available online learning arrangements and programme schedules across partner universities before you apply.',
  cards: [
    {
      badge: 'Delivery',
      title: 'Structured online arrangements',
      tone: 'online',
      bullets: [
        'Digital study materials and semester-wise modules',
        'Recorded lectures and scheduled sessions where offered',
        'Delivery format and timings specified per programme',
      ],
    },
    {
      badge: 'Portal',
      title: 'Guided academic & platform access',
      tone: 'online',
      bullets: [
        'Learning access activated after admission and payment confirmation',
        'Coursework, assessments, and progress tracking in one portal',
        'Admission and learner support throughout your programme',
      ],
    },
  ],
  mix: {
    onlinePercent: 100,
    campusPercent: 0,
    onlineLabel: 'Online delivery',
    campusLabel: 'Programme-specific schedules',
    note: 'Schedules, live sessions, and study formats vary by university and programme.',
  },
};

export const ADMISSIONS_TIMELINE = {
  heading: 'Admission timeline',
  subtext: 'Plan ahead so you never miss the closing date.',
  milestones: [
    {
      title: 'Applications open',
      detail: 'Register and start your application',
    },
    {
      title: 'Applications close',
      detail: 'Two weeks before the intake starts',
    },
    {
      title: 'Intake starts',
      detail: 'January 2027 (sample)',
    },
  ],
};

export const BEFORE_YOU_APPLY_CARDS = [
  {
    title: 'Eligibility',
    icon: 'eligibility',
    items: [
      "Bachelor's degree from a recognised university",
      'MBA: 2 years of work experience preferred',
      'Diploma: open to final-year graduates',
    ],
  },
  {
    title: 'Documents',
    icon: 'documents',
    items: [
      'Degree certificate and transcripts',
      'Government photo ID',
      'Updated CV',
    ],
  },
  {
    title: 'International applicants',
    icon: 'international',
    items: [
      'English test if your degree was not in English',
      'Attested copies of documents',
      'Campus session dates shared early so you can plan travel',
    ],
  },
];

export const ADMISSIONS_CTA = {
  heading: 'Start Your SkillsPath Journey',
  text: 'Your next academic opportunity starts with the right programme. Explore university programmes across different fields and take the next step towards your educational goals.',
  primaryLabel: 'Explore Programmes',
  primaryHref: '/courses',
  secondaryLabel: 'Get Guidance',
  secondaryHref: '/contact',
};
