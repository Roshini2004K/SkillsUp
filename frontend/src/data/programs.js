// Placeholder program catalog and field metadata for Learnsphere.
// University names, taglines, curriculum items, career paths, and eligibility
// are sample content designed to be replaced with partner university data.

export const FIELD_META = {
  Management: {
    icon: 'management',
    gradient: ['#4b25c4', '#9b6dff'],
    whoFor:
      'Mid-career managers, team leads, and aspiring executives looking to sharpen strategic decision-making and cross-functional leadership.',
    highlights: [
      'Live weekend masterclasses with senior industry practitioners',
      'Applied boardroom case studies and quarterly leadership sprints',
      'Dedicated academic mentor from admission through graduation',
    ],
    learn: [
      'Corporate Strategy, Competitive Positioning & Governance',
      'Financial Accounting, Valuation & Capital Allocation',
      'Organisational Design, People Leadership & Change Management',
      'Capstone Strategy Consulting Project with Industry Feedback',
    ],
    jobs: [
      'Business Operations Manager',
      'Strategy Consultant',
      'General Manager',
      'People & Talent Partner',
    ],
    eligibility:
      "Bachelor's degree in any discipline with at least 50% aggregate marks. Working professionals with 1+ year of experience are preferred for executive tracks.",
  },
  Finance: {
    icon: 'finance',
    gradient: ['#0f6bd6', '#5bb5ff'],
    whoFor:
      'Finance analysts, banking professionals, and founders building fluency in corporate finance, fintech ecosystems, and modern risk models.',
    highlights: [
      'Hands-on financial modelling, valuation, and risk labs',
      'Real-world fintech product, payments, and regulatory case studies',
      'Portfolio reviews and interview prep with finance mentors',
    ],
    learn: [
      'Corporate Finance, Capital Markets & Investment Analysis',
      'Digital Banking, Payments Architecture & Fintech Innovation',
      'Quantitative Risk Management, Derivatives & Treasury Operations',
      'Applied Financial Modelling & Valuation Capstone',
    ],
    jobs: [
      'Financial Analyst',
      'Fintech Product Manager',
      'Corporate Treasury Lead',
      'Investment & Risk Associate',
    ],
    eligibility:
      "Bachelor's degree in commerce, business, economics, engineering, or any discipline with foundational quantitative comfort.",
  },
  'Analytics & AI': {
    icon: 'analytics',
    gradient: ['#7a1fa2', '#d17bff'],
    whoFor:
      'Analysts, engineers, and business leaders who want to translate data pipelines and applied AI into measurable business decisions.',
    highlights: [
      'Project-first curriculum using Python, SQL, BI tools, and modern ML',
      'Weekly guided coding clinics and dataset review sessions',
      'Build a recruiter-ready analytics and AI capstone portfolio',
    ],
    learn: [
      'Applied Statistics, SQL & Business Data Visualisation',
      'Predictive Modelling, Machine Learning & Experimentation',
      'Generative AI Strategy, LLM Workflows & Responsible Governance',
      'End-to-End Business Analytics & AI Deployment Capstone',
    ],
    jobs: [
      'Business Analytics Manager',
      'Data Analyst',
      'AI Product Strategist',
      'Decision Science Consultant',
    ],
    eligibility:
      "Bachelor's degree in any discipline. Prior programming experience is helpful but not mandatory; guided Python and SQL primers are included.",
  },
  Marketing: {
    icon: 'marketing',
    gradient: ['#d6336c', '#ff9ec4'],
    whoFor:
      'Brand builders, growth marketers, and agency professionals aiming to master full-funnel acquisition, brand positioning, and analytics.',
    highlights: [
      'Campaign teardown workshops across D2C, B2B, and global brands',
      'Performance marketing, attribution, and CRM automation playbooks',
      'Hands-on brand strategy pitch reviewed by CMO mentors',
    ],
    learn: [
      'Consumer Insights, Brand Architecture & Positioning Strategy',
      'Performance Marketing, SEO/SEM & Paid Acquisition Systems',
      'Marketing Analytics, Attribution & Retention Lifecycle Design',
      'Integrated Omnichannel Brand & Growth Launch Capstone',
    ],
    jobs: [
      'Brand Strategy Manager',
      'Growth Marketing Lead',
      'Digital Acquisition Specialist',
      'Product Marketing Manager',
    ],
    eligibility:
      "Bachelor's degree in any discipline. Ideal for early- to mid-career marketers, sales professionals, and entrepreneurs.",
  },
  Technology: {
    icon: 'technology',
    gradient: ['#0e8a8a', '#4fd1c5'],
    whoFor:
      'Software engineers, IT leads, and systems architects stepping into cloud infrastructure, DevOps automation, and enterprise technology leadership.',
    highlights: [
      'Guided cloud architecture, CI/CD, and container orchestration labs',
      'Enterprise IT governance, cybersecurity, and scale-up case studies',
      'Architecture design reviews led by principal engineering mentors',
    ],
    learn: [
      'Enterprise Cloud Architecture, Microservices & System Design',
      'DevOps Pipelines, Infrastructure as Code & Site Reliability',
      'IT Governance, Cybersecurity & Digital Transformation Strategy',
      'Production Cloud & Technology Modernisation Capstone',
    ],
    jobs: [
      'IT Program Manager',
      'Cloud Solutions Architect',
      'DevOps & SRE Lead',
      'Technology Delivery Manager',
    ],
    eligibility:
      "Bachelor's degree in engineering, computer science, IT, or any discipline with working familiarity in software or technical teams.",
  },
};

import {
  getBudgetThresholds,
  getFee,
  getMonthlyEmi,
} from './fees.config';
import { formatCurrencyAmount } from '../services/countryCurrencyService';

export const PROGRAMS = [
  {
    id: 0,
    slug: 'executive-mba-business-administration',
    title: 'Executive MBA in Business Administration',
    level: 'MBA',
    field: 'Management',
    degree: "Master's degree",
    months: 24,
    fee: getFee(0, 'INR'),
    tag: 'Most popular',
    hybrid: true,
    tagline:
      'Build boardroom-ready leadership across strategy, finance, and operations without pausing your career.',
    university: 'Northbridge University',
  },
  {
    id: 1,
    slug: 'mba-digital-finance-fintech',
    title: 'MBA in Digital Finance and Fintech',
    level: 'MBA',
    field: 'Finance',
    degree: "Master's degree",
    months: 24,
    fee: getFee(1, 'INR'),
    tag: 'Trending',
    hybrid: true,
    tagline:
      'Master corporate valuation, digital payments, and modern financial risk for high-growth finance roles.',
    university: 'Crestwood School of Business',
  },
  {
    id: 2,
    slug: 'pg-diploma-data-analytics',
    title: 'PG Diploma in Data Analytics',
    level: 'Diploma',
    field: 'Analytics & AI',
    degree: 'Postgraduate diploma',
    months: 12,
    fee: getFee(2, 'INR'),
    tag: 'Trending',
    hybrid: false,
    tagline:
      'Turn raw business data into executive dashboards and predictive insights in twelve focused months.',
    university: 'Aldenbrook University',
  },
  {
    id: 3,
    slug: 'mba-business-analytics-ai',
    title: 'MBA in Business Analytics and AI',
    level: 'MBA',
    field: 'Analytics & AI',
    degree: "Master's degree",
    months: 24,
    fee: getFee(3, 'INR'),
    tag: 'New',
    hybrid: true,
    tagline:
      'Combine enterprise management with applied machine learning and AI strategy to lead data-driven teams.',
    university: 'Aldenbrook University',
  },
  {
    id: 4,
    slug: 'mba-marketing-brand-strategy',
    title: 'MBA in Marketing and Brand Strategy',
    level: 'MBA',
    field: 'Marketing',
    degree: "Master's degree",
    months: 24,
    fee: getFee(4, 'INR'),
    tag: '',
    hybrid: true,
    tagline:
      'Craft differentiated brand positioning and measurable full-funnel growth campaigns across modern channels.',
    university: 'Meridian Institute of Management',
  },
  {
    id: 5,
    slug: 'mba-human-resource-management',
    title: 'MBA in Human Resource Management',
    level: 'MBA',
    field: 'Management',
    degree: "Master's degree",
    months: 24,
    fee: getFee(5, 'INR'),
    tag: '',
    hybrid: false,
    tagline:
      'Lead people analytics, organisational design, and talent strategy for distributed modern workplaces.',
    university: 'Northbridge University',
  },
  {
    id: 6,
    slug: 'pg-diploma-financial-management',
    title: 'PG Diploma in Financial Management',
    level: 'Diploma',
    field: 'Finance',
    degree: 'Postgraduate diploma',
    months: 12,
    fee: getFee(6, 'INR'),
    tag: '',
    hybrid: false,
    tagline:
      'Strengthen your command of budgeting, capital structure, and financial reporting in one practical year.',
    university: 'Crestwood School of Business',
  },
  {
    id: 7,
    slug: 'pg-diploma-digital-marketing',
    title: 'PG Diploma in Digital Marketing',
    level: 'Diploma',
    field: 'Marketing',
    degree: 'Postgraduate diploma',
    months: 9,
    fee: getFee(7, 'INR'),
    tag: 'New',
    hybrid: false,
    tagline:
      'Launch high-converting paid, organic, and retention campaigns with real-world performance frameworks.',
    university: 'Meridian Institute of Management',
  },
  {
    id: 8,
    slug: 'mba-information-technology-management',
    title: 'MBA in Information Technology Management',
    level: 'MBA',
    field: 'Technology',
    degree: "Master's degree",
    months: 24,
    fee: getFee(8, 'INR'),
    tag: '',
    hybrid: true,
    tagline:
      'Bridge engineering execution and business strategy to deliver resilient enterprise technology initiatives.',
    university: 'Harlow Institute of Technology',
  },
  {
    id: 9,
    slug: 'pg-diploma-cloud-devops',
    title: 'PG Diploma in Cloud and DevOps',
    level: 'Diploma',
    field: 'Technology',
    degree: 'Postgraduate diploma',
    months: 12,
    fee: getFee(9, 'INR'),
    tag: 'Trending',
    hybrid: true,
    tagline:
      'Architect scalable cloud workloads and automated CI/CD delivery pipelines with hands-on infrastructure labs.',
    university: 'Harlow Institute of Technology',
  },
];

export const TAG_RANK = {
  'Most popular': 0,
  Trending: 1,
  New: 2,
  '': 3,
};

export const PROGRAM_LEVELS = ['All', 'MBA', 'Diploma'];

export const LEARNING_MODES = ['All', 'Online', 'Hybrid'];

export const PROGRAM_FIELDS = [...new Set(PROGRAMS.map((p) => p.field))];

export const PROGRAM_UNIVERSITIES = [...new Set(PROGRAMS.map((p) => p.university))];

export function getBudgetOptions(currencyOrCountry = 'USD') {
  const caps = getBudgetThresholds(currencyOrCountry);
  return [
    { value: 0, label: 'Any budget' },
    ...caps.map((cap) => ({
      value: cap,
      label: `Up to ${formatCurrencyAmount(cap, currencyOrCountry)}`,
    })),
  ];
}

export const BUDGET_OPTIONS = getBudgetOptions('USD');

export const EMI_TENURES = [6, 12, 18, 24];

export function computeMonthlyEmi(totalFee, months) {
  const safeMonths = Math.max(1, Number(months) || 1);
  return Math.round(Number(totalFee || 0) / safeMonths);
}

export function computeTotalPayable(totalFee) {
  return Math.round(Number(totalFee || 0));
}

export function formatINR(amount) {
  return formatCurrencyAmount(amount, 'INR');
}

export { getFee, getMonthlyEmi };

export const PROGRAM_DURATIONS = [...new Set(PROGRAMS.map((p) => p.months))].sort((a, b) => a - b);

export const FEATURED_PROGRAM = PROGRAMS[0];

export function getCourseByParam(param) {
  if (!param) return null;
  const normalized = String(param).trim().toLowerCase();
  return (
    PROGRAMS.find(
      (p) => p.slug === normalized || String(p.id) === normalized
    ) || null
  );
}

export function getSemesterCurriculum(program) {
  if (!program) return [];
  const meta = FIELD_META[program.field] || FIELD_META.Management;
  const learn = meta.learn || [];

  if (program.months >= 24) {
    return [
      {
        semester: 'Semester 1',
        title: 'Core Foundations',
        modules: [
          'Managerial Economics & Business Decision Analysis',
          learn[1] || 'Financial Accounting & Corporate Reporting',
          learn[0] || 'Core Domain Strategy & Foundations',
        ],
      },
      {
        semester: 'Semester 2',
        title: 'Functional Specialization',
        modules: [
          learn[2] || 'Applied Specialization Workshops',
          'Data-Driven Decision Making & Applied Quantitative Lab',
          'Organisational Leadership & Team Communication',
        ],
      },
      {
        semester: 'Semester 3',
        title: 'Advanced Electives & Practice',
        modules: [
          `${program.field} Studio & Executive Case Seminars`,
          'Global Markets, Operations & Risk Governance',
          'Industry Mentor Review & Pre-Capstone Proposal',
        ],
      },
      {
        semester: 'Semester 4',
        title: 'Applied Capstone Project',
        modules: [
          learn[3] || 'Real-World Industry Capstone Project',
          'Live Faculty & Practitioner Panel Presentation',
          'Career Portfolio & Interview Readiness Clinics',
        ],
      },
    ];
  }

  return [
    {
      semester: 'Semester 1',
      title: 'Core Frameworks & Tools',
      modules: [
        learn[0] || `Foundations of ${program.field}`,
        learn[1] || 'Applied Methods & Problem Solving',
      ],
    },
    {
      semester: 'Semester 2',
      title: 'Applied Practice & Capstone',
      modules: [
        learn[2] || 'Domain Implementation & Case Labs',
        learn[3] || `Applied ${program.field} Capstone Project`,
      ],
    },
  ];
}
