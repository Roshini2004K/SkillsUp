// Editable content arrays for <AdmissionsSection />.
// Update step copy, banner colours, hybrid cards, timeline dates, or eligibility cards here.
// FAQ items are imported from the centralized /src/data/faq.js module.

export { ADMISSIONS_FAQ } from './faq';

export const ADMISSIONS_HEADER = {
  eyebrow: 'ADMISSIONS',
  heading: 'Apply in four steps',
  subtext:
    'Next intake: January 2027 (sample). Applications close two weeks before it starts.',
  badges: [
    { label: 'Applications open', tone: 'open' },
    { label: 'Hybrid learning', tone: 'default' },
    { label: 'Live online + campus sessions', tone: 'default' },
    { label: 'Pay in instalments', tone: 'default' },
  ],
};

export const ADMISSIONS_STEPS = [
  {
    step: 1,
    tabTitle: 'REGISTER',
    title: 'Register',
    lead: 'Create your account and choose a hybrid program.',
    bullets: [
      'Browse MBA and PG Diploma programs that mix online and campus learning',
      'Pick your preferred campus centre for in-person sessions',
      'Ask an advisor how the hybrid schedule works',
    ],
    tip: 'check the campus session dates before you choose.',
    screen: 'register',
    theme: {
      bg: '#A7DDB4',
      ink: '#0F2A1A',
      accent: '#1F9D55',
      pillBg: 'rgba(15, 42, 26, 0.1)',
      tipBg: 'rgba(255, 122, 26, 0.16)',
      tipBorder: 'rgba(196, 82, 0, 0.28)',
      tipInk: '#5A2600',
      trackBg: 'rgba(15, 42, 26, 0.16)',
    },
  },
  {
    step: 2,
    tabTitle: 'UPLOAD',
    title: 'Upload documents',
    lead: 'Send your certificates and ID.',
    bullets: [
      'Degree certificate and transcripts',
      'Government photo ID and updated CV',
      'Attested copies if you are an international applicant',
    ],
    tip: 'scan in good light so every line is readable.',
    screen: 'upload',
    theme: {
      bg: '#DACDFB',
      ink: '#241346',
      accent: '#7C5CE0',
      pillBg: 'rgba(36, 19, 70, 0.1)',
      tipBg: 'rgba(255, 122, 26, 0.15)',
      tipBorder: 'rgba(196, 82, 0, 0.26)',
      tipInk: '#5A2600',
      trackBg: 'rgba(36, 19, 70, 0.16)',
    },
  },
  {
    step: 3,
    tabTitle: 'PAY',
    title: 'Pay the fee',
    lead: 'Pay in full or in easy instalments.',
    bullets: [
      'Fee covers your online classes and campus sessions (sample)',
      'See your fee and EMI before you pay',
      'Receive a payment confirmation',
    ],
    tip: 'compare plans on the Fees page first.',
    screen: 'payment',
    theme: {
      bg: '#FFD3E1',
      ink: '#4A1230',
      accent: '#E8447E',
      pillBg: 'rgba(74, 18, 48, 0.1)',
      tipBg: 'rgba(255, 122, 26, 0.16)',
      tipBorder: 'rgba(196, 82, 0, 0.28)',
      tipInk: '#5A2600',
      trackBg: 'rgba(74, 18, 48, 0.16)',
    },
  },
  {
    step: 4,
    tabTitle: 'LEARN',
    title: 'Start learning',
    lead: 'Get your login and join your first class.',
    bullets: [
      'Join your first live online class on LearnSpace',
      'Attend your campus orientation and in-person sessions',
      'Meet your advisor and classmates',
    ],
    tip: 'add your campus session dates to your calendar.',
    screen: 'welcome',
    theme: {
      bg: '#111111',
      ink: '#FFFFFF',
      accent: '#FF7A1A',
      pillBg: 'rgba(255, 255, 255, 0.14)',
      tipBg: 'rgba(255, 122, 26, 0.2)',
      tipBorder: 'rgba(255, 122, 26, 0.45)',
      tipInk: '#FFD2AE',
      trackBg: 'rgba(255, 255, 255, 0.2)',
      dark: true,
    },
  },
];

export const HYBRID_SECTION = {
  heading: 'How hybrid learning works',
  subtext:
    'Study mostly online around your work, and come together on campus for the moments that matter.',
  cards: [
    {
      badge: 'Online',
      title: 'Learn from anywhere',
      tone: 'online',
      bullets: [
        'Live evening and weekend classes',
        'Recorded lectures to watch anytime',
        'Assignments and projects on LearnSpace',
      ],
    },
    {
      badge: 'On campus',
      title: 'Learn face to face',
      tone: 'campus',
      bullets: [
        'Orientation and networking sessions',
        'Workshops with faculty',
        'Group projects and assessments',
      ],
    },
  ],
  mix: {
    onlinePercent: 75,
    campusPercent: 25,
    onlineLabel: 'Online learning',
    campusLabel: 'Campus sessions',
    note: 'Sample illustration. The online and campus mix and session dates vary by program.',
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
  heading: 'Ready to begin your application?',
  text: 'Start today and secure your place for the next intake.',
  primaryLabel: 'Apply Now',
  primaryHref: '#apply',
  secondaryLabel: 'Talk to an advisor',
  secondaryHref: '#apply',
};
