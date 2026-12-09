// Sample curriculum structure for Learnsphere University (Pro light page).
// Replace with official syllabus content before production release.

export const CURRICULUM_HEADER = {
  eyebrow: 'Curriculum',
  title: 'Built for modern decision-makers',
  subtitle:
    'A structured two-year pathway combining core business foundations, focused electives, and an industry-mentored capstone.',
  ctaLabel: 'Browse syllabus resources',
  ctaHref: '/resources?category=curriculum',
  sampleNote: 'Sample curriculum outline — subject to academic board review.',
};

export const CURRICULUM_COLUMNS = [
  {
    id: 'year-1',
    numeral: '01',
    tag: 'Terms 1–2',
    title: 'Year 1: Foundations',
    summary: 'Build fluency across finance, economics, marketing, and quantitative analysis.',
    items: [
      'Managerial economics & global markets',
      'Financial accounting & corporate reporting',
      'Marketing management & brand positioning',
      'Data analytics for business decisions',
      'Organisational behaviour & people leadership',
    ],
  },
  {
    id: 'year-2',
    numeral: '02',
    tag: 'Terms 3–4',
    title: 'Year 2: Electives',
    summary: 'Tailor your specialization with applied tracks led by practising executives.',
    items: [
      'Corporate finance or growth marketing track',
      'Applied analytics or global operations',
      'Executive leadership in practice',
      'Competitive business strategy & governance',
      'Digital transformation & AI workflows',
    ],
  },
  {
    id: 'capstone',
    numeral: '03',
    tag: 'Final Term',
    title: 'Capstone project',
    summary: 'Translate two years of theory into a measurable deliverable for your portfolio.',
    items: [
      'Solve a real company strategic problem',
      'Weekly 1-on-1 guidance from an industry mentor',
      'Boardroom-style final executive presentation',
      'Evaluated and graded by a senior faculty panel',
      'Publishable case summary for career portfolios',
    ],
  },
];
