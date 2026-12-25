/**
 * Learning Pathways — editable tabs & sample programmes data.
 *
 * To swap in live API data later:
 * 1. Fetch programmes from your API (each item needs: id, title, studyArea,
 *    university, months, qualification, fee).
 * 2. Pass them via `<LearningPathways programmes={apiProgrammes} />` or
 *    replace `PATHWAY_PROGRAMMES` below.
 */

export const PATHWAY_HEADER = {
  title: 'Explore Your Learning Pathways',
  subtitle: 'Your learning journey should reflect where you want to go.',
  badge: 'Interactive Career Pathways',
};

export const PATHWAY_TABS = [
  {
    id: 'bachelors',
    code: '01',
    tabLabel: "Bachelor's Degrees",
    kicker: 'Pathway 01',
    title: 'Foundational Degree Programmes',
    description:
      'Build strong academic and career foundations with accredited undergraduate degrees designed for emerging professionals and lifelong learners, combining structured core coursework, guided faculty mentorship, and practical capstone projects.',
    learnersCount: 18000,
    learnersSuffix: '+',
    learnersLabel: 'Learners enrolled',
    duration: '3–4 years',
    durationLabel: 'Typical duration',
    qualification: "Bachelor's",
    ctaLabel: 'Explore Matching Programmes',
    ctaHref: '/courses?programmeLevel=UG',
  },
  {
    id: 'masters-mba',
    code: '02',
    tabLabel: "Master's & MBA",
    kicker: 'Pathway 02',
    title: 'Advanced Postgraduate Programmes',
    description:
      'Accelerate into senior leadership and specialist roles with industry-aligned Master’s and MBA programmes from top partner universities, featuring live executive case discussions, strategic electives, and flexible online pacing.',
    learnersCount: 9500,
    learnersSuffix: '+',
    learnersLabel: 'Learners enrolled',
    duration: '1–2 years',
    durationLabel: 'Typical duration',
    qualification: 'MBA',
    ctaLabel: 'Explore Matching Programmes',
    ctaHref: '/courses?programmeLevel=PG',
  },
  {
    id: 'diplomas',
    code: '03',
    tabLabel: 'Diplomas & PG Diplomas',
    kicker: 'Pathway 03',
    title: 'Focused Diploma Programmes',
    description:
      'Gain job-ready domain depth through intensive diploma and PG diploma tracks built around applied projects, real-world case studies, and structured portfolio reviews tailored for rapid career transition.',
    learnersCount: 7200,
    learnersSuffix: '+',
    learnersLabel: 'Learners enrolled',
    duration: '6–12 months',
    durationLabel: 'Typical duration',
    qualification: 'PG Diploma',
    ctaLabel: 'Explore Matching Programmes',
    ctaHref: '/courses?programmeLevel=Diploma',
  },
  {
    id: 'certifications',
    code: '04',
    tabLabel: 'Certification & Short Courses',
    kicker: 'Pathway 04',
    title: 'Targeted Skill-Building Programmes',
    description:
      'Close high-impact skill gaps quickly with focused certificate programmes taught by industry practitioners and university faculty, pairing hands-on labs with verified credentials you can apply immediately at work.',
    learnersCount: 12000,
    learnersSuffix: '+',
    learnersLabel: 'Learners enrolled',
    duration: '3–4 months',
    durationLabel: 'Typical duration',
    qualification: 'Certificate',
    ctaLabel: 'Explore Matching Programmes',
    ctaHref: '/courses?programmeLevel=Certificate',
  },
];

export const PATHWAY_PROGRAMMES = [
  // Bachelor's
  {
    id: 'pw-bba-digital',
    title: 'BBA in Digital Business & Strategy',
    studyArea: 'Business & Management',
    university: 'Crestwood Business School',
    months: 36,
    qualification: "Bachelor's",
    fee: 180000,
  },
  {
    id: 'pw-bca-cloud',
    title: 'BCA in Cloud & Full-Stack Engineering',
    studyArea: 'Technology & Computer Science',
    university: 'Harlow Institute of Technology',
    months: 36,
    qualification: "Bachelor's",
    fee: 210000,
  },
  {
    id: 'pw-bcom-fintech',
    title: 'B.Com (Hons) in FinTech & Accounting',
    studyArea: 'Finance & Accounting',
    university: 'Meridian School of Management',
    months: 36,
    qualification: "Bachelor's",
    fee: 165000,
  },
  {
    id: 'pw-bsc-datascience',
    title: 'B.Sc in Applied Data Science & AI',
    studyArea: 'AI & Data Science',
    university: 'Northbridge University',
    months: 48,
    qualification: "Bachelor's",
    fee: 240000,
  },

  // MBA
  {
    id: 'pw-mba-analytics',
    title: 'MBA in Business Analytics & Strategy',
    studyArea: 'Business & Management',
    university: 'Crestwood Business School',
    months: 24,
    qualification: 'MBA',
    fee: 320000,
  },
  {
    id: 'pw-mba-finance',
    title: 'Executive MBA in Corporate Finance',
    studyArea: 'Finance & Accounting',
    university: 'Meridian School of Management',
    months: 18,
    qualification: 'MBA',
    fee: 385000,
  },
  {
    id: 'pw-mba-product',
    title: 'MBA in Product & Digital Transformation',
    studyArea: 'Technology & Management',
    university: 'Harlow Institute of Technology',
    months: 24,
    qualification: 'MBA',
    fee: 350000,
  },
  {
    id: 'pw-mba-healthcare',
    title: 'MBA in Healthcare & Hospital Management',
    studyArea: 'Healthcare & Life Sciences',
    university: 'Aldenbrook University',
    months: 24,
    qualification: 'MBA',
    fee: 295000,
  },

  // PG Diploma
  {
    id: 'pw-pgd-ml',
    title: 'PG Diploma in Machine Learning & GenAI',
    studyArea: 'AI & Data Science',
    university: 'Harlow Institute of Technology',
    months: 11,
    qualification: 'PG Diploma',
    fee: 145000,
  },
  {
    id: 'pw-pgd-ux',
    title: 'PG Diploma in Product Design & UX Systems',
    studyArea: 'Design & Creative Studies',
    university: 'Kensington School of Design',
    months: 9,
    qualification: 'PG Diploma',
    fee: 120000,
  },
  {
    id: 'pw-pgd-finrisk',
    title: 'PG Diploma in Financial Risk & Compliance',
    studyArea: 'Finance & Law',
    university: 'Northbridge Law & Finance',
    months: 12,
    qualification: 'PG Diploma',
    fee: 135000,
  },
  {
    id: 'pw-pgd-supply',
    title: 'PG Diploma in Global Supply Chain Ops',
    studyArea: 'Business & Operations',
    university: 'Meridian School of Management',
    months: 9,
    qualification: 'PG Diploma',
    fee: 115000,
  },

  // Certificate
  {
    id: 'pw-cert-genai',
    title: 'Professional Certificate in Applied GenAI',
    studyArea: 'AI & Data Science',
    university: 'Harlow Institute of Technology',
    months: 4,
    qualification: 'Certificate',
    fee: 48000,
  },
  {
    id: 'pw-cert-pm',
    title: 'Certificate in Agile Product Leadership',
    studyArea: 'Business & Management',
    university: 'Crestwood Business School',
    months: 3,
    qualification: 'Certificate',
    fee: 42000,
  },
  {
    id: 'pw-cert-growth',
    title: 'Certificate in Growth Marketing & Analytics',
    studyArea: 'Marketing & Communication',
    university: 'Kensington School of Design',
    months: 3,
    qualification: 'Certificate',
    fee: 38000,
  },
  {
    id: 'pw-cert-cloud',
    title: 'Certificate in Cloud DevOps & Kubernetes',
    studyArea: 'Technology & Computer Science',
    university: 'Northbridge University',
    months: 4,
    qualification: 'Certificate',
    fee: 52000,
  },
];

const INR_FORMATTER = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function formatInrFee(amount) {
  return INR_FORMATTER.format(Number(amount) || 0);
}

export function formatDurationMonths(months) {
  const m = Number(months);
  if (!Number.isFinite(m) || m <= 0) return 'Flexible';
  if (m >= 12 && m % 12 === 0) {
    const years = m / 12;
    return `${years} ${years === 1 ? 'year' : 'years'}`;
  }
  return `${m} ${m === 1 ? 'month' : 'months'}`;
}

export function getProgrammesByQualification(qualification, programmes = PATHWAY_PROGRAMMES) {
  return programmes.filter((item) => item.qualification === qualification);
}
