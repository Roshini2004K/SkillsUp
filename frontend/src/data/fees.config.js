/**
 * Single source of truth for fixed program fees across supported currencies.
 * Prices are static regional schedules (never dynamically converted from FX rates).
 */

export const FIXED_FEE_CURRENCIES = ['INR', 'USD', 'GBP', 'EUR', 'AED'];

export const FEE_LIST_PROGRAMS = [
  {
    id: 0,
    slug: 'executive-mba-business-administration',
    name: 'Executive MBA in Business Administration',
    months: 24,
    prices: { INR: 180000, USD: 4800, GBP: 3850, EUR: 4400, AED: 17500 },
    discounts: { INR: 15000, USD: 400, GBP: 300, EUR: 350, AED: 1500 },
  },
  {
    id: 1,
    slug: 'mba-digital-finance-fintech',
    name: 'MBA in Digital Finance and Fintech',
    months: 24,
    prices: { INR: 195000, USD: 5100, GBP: 4100, EUR: 4700, AED: 18800 },
    discounts: { INR: 15000, USD: 350, GBP: 300, EUR: 350, AED: 1200 },
  },
  {
    id: 2,
    slug: 'pg-diploma-data-analytics',
    name: 'PG Diploma in Data Analytics',
    months: 12,
    prices: { INR: 115000, USD: 2950, GBP: 2350, EUR: 2700, AED: 10800 },
    discounts: { INR: 10000, USD: 250, GBP: 200, EUR: 200, AED: 800 },
  },
  {
    id: 3,
    slug: 'mba-business-analytics-ai',
    name: 'MBA in Business Analytics and AI',
    months: 24,
    prices: { INR: 210000, USD: 5400, GBP: 4300, EUR: 4950, AED: 19800 },
    discounts: { INR: 20000, USD: 450, GBP: 350, EUR: 400, AED: 1500 },
  },
  {
    id: 4,
    slug: 'mba-marketing-brand-strategy',
    name: 'MBA in Marketing and Brand Strategy',
    months: 24,
    prices: { INR: 165000, USD: 4300, GBP: 3450, EUR: 3950, AED: 15800 },
    discounts: { INR: 10000, USD: 300, GBP: 250, EUR: 300, AED: 1000 },
  },
  {
    id: 5,
    slug: 'mba-human-resource-management',
    name: 'MBA in Human Resource Management',
    months: 24,
    prices: { INR: 145000, USD: 3900, GBP: 3100, EUR: 3600, AED: 14200 },
    discounts: { INR: 10000, USD: 300, GBP: 200, EUR: 250, AED: 900 },
  },
  {
    id: 6,
    slug: 'pg-diploma-financial-management',
    name: 'PG Diploma in Financial Management',
    months: 12,
    prices: { INR: 95000, USD: 2450, GBP: 1950, EUR: 2250, AED: 8900 },
    discounts: { INR: 5000, USD: 200, GBP: 150, EUR: 150, AED: 600 },
  },
  {
    id: 7,
    slug: 'pg-diploma-digital-marketing',
    name: 'PG Diploma in Digital Marketing',
    months: 9,
    prices: { INR: 75000, USD: 1950, GBP: 1550, EUR: 1800, AED: 7200 },
    discounts: { INR: 5000, USD: 150, GBP: 100, EUR: 150, AED: 500 },
  },
  {
    id: 8,
    slug: 'mba-information-technology-management',
    name: 'MBA in Information Technology Management',
    months: 24,
    prices: { INR: 185000, USD: 4900, GBP: 3900, EUR: 4500, AED: 18000 },
    discounts: { INR: 15000, USD: 350, GBP: 300, EUR: 350, AED: 1200 },
  },
  {
    id: 9,
    slug: 'pg-diploma-cloud-devops',
    name: 'PG Diploma in Cloud and DevOps',
    months: 12,
    prices: { INR: 125000, USD: 3200, GBP: 2550, EUR: 2950, AED: 11700 },
    discounts: { INR: 10000, USD: 250, GBP: 200, EUR: 200, AED: 900 },
  },
  {
    id: 10,
    slug: 'bba-global-business-operations',
    name: "Bachelor's Degree in Global Business Operations",
    months: 36,
    prices: { INR: 135000, USD: 3600, GBP: 2872, EUR: 3293, AED: 13235 },
    discounts: { INR: 0, USD: 0, GBP: 0, EUR: 0, AED: 0 },
  },
  {
    id: 11,
    slug: 'certificate-strategic-project-leadership',
    name: 'Professional Certificate in Strategic Project Leadership',
    months: 6,
    prices: { INR: 48000, USD: 1280, GBP: 1021, EUR: 1171, AED: 4706 },
    discounts: { INR: 0, USD: 0, GBP: 0, EUR: 0, AED: 0 },
  },
  {
    id: 12,
    slug: 'bsc-computer-science-cloud-systems',
    name: 'B.Sc. in Computer Science & Cloud Systems',
    months: 36,
    prices: { INR: 148000, USD: 3947, GBP: 3149, EUR: 3610, AED: 14510 },
    discounts: { INR: 0, USD: 0, GBP: 0, EUR: 0, AED: 0 },
  },
  {
    id: 13,
    slug: 'short-course-full-stack-web-engineering',
    name: 'Full-Stack Web Engineering Skill Track',
    months: 4,
    prices: { INR: 36000, USD: 960, GBP: 766, EUR: 878, AED: 3529 },
    discounts: { INR: 0, USD: 0, GBP: 0, EUR: 0, AED: 0 },
  },
  {
    id: 14,
    slug: 'msc-artificial-intelligence-machine-learning',
    name: 'M.Sc. in Artificial Intelligence & Machine Learning',
    months: 24,
    prices: { INR: 198000, USD: 5280, GBP: 4213, EUR: 4829, AED: 19412 },
    discounts: { INR: 0, USD: 0, GBP: 0, EUR: 0, AED: 0 },
  },
  {
    id: 15,
    slug: 'certificate-applied-generative-ai',
    name: 'Professional Certificate in Applied Generative AI',
    months: 6,
    prices: { INR: 52000, USD: 1387, GBP: 1106, EUR: 1268, AED: 5098 },
    discounts: { INR: 0, USD: 0, GBP: 0, EUR: 0, AED: 0 },
  },
  {
    id: 16,
    slug: 'bcom-corporate-accounting-auditing',
    name: 'B.Com. in Corporate Accounting & Auditing',
    months: 36,
    prices: { INR: 128000, USD: 3413, GBP: 2723, EUR: 3122, AED: 12549 },
    discounts: { INR: 0, USD: 0, GBP: 0, EUR: 0, AED: 0 },
  },
  {
    id: 17,
    slug: 'pg-diploma-investment-risk-analysis',
    name: 'PG Diploma in Investment & Risk Analysis',
    months: 12,
    prices: { INR: 92000, USD: 2453, GBP: 1957, EUR: 2244, AED: 9020 },
    discounts: { INR: 0, USD: 0, GBP: 0, EUR: 0, AED: 0 },
  },
  {
    id: 18,
    slug: 'ba-digital-media-strategic-communication',
    name: 'B.A. in Digital Media & Strategic Communication',
    months: 36,
    prices: { INR: 122000, USD: 3253, GBP: 2596, EUR: 2976, AED: 11961 },
    discounts: { INR: 0, USD: 0, GBP: 0, EUR: 0, AED: 0 },
  },
  {
    id: 19,
    slug: 'short-course-performance-marketing-analytics',
    name: 'Performance Marketing & Growth Analytics Sprint',
    months: 3,
    prices: { INR: 29000, USD: 773, GBP: 617, EUR: 707, AED: 2843 },
    discounts: { INR: 0, USD: 0, GBP: 0, EUR: 0, AED: 0 },
  },
  {
    id: 20,
    slug: 'diploma-ux-ui-product-design',
    name: 'Diploma in UX/UI & Digital Product Design',
    months: 12,
    prices: { INR: 84000, USD: 2240, GBP: 1787, EUR: 2049, AED: 8235 },
    discounts: { INR: 0, USD: 0, GBP: 0, EUR: 0, AED: 0 },
  },
  {
    id: 21,
    slug: 'certificate-visual-brand-motion-design',
    name: 'Professional Certificate in Visual Brand & Motion Design',
    months: 6,
    prices: { INR: 45000, USD: 1200, GBP: 957, EUR: 1098, AED: 4412 },
    discounts: { INR: 0, USD: 0, GBP: 0, EUR: 0, AED: 0 },
  },
  {
    id: 22,
    slug: 'btech-industrial-automation-iot',
    name: "Bachelor's Degree in Industrial Automation & IoT",
    months: 36,
    prices: { INR: 156000, USD: 4160, GBP: 3319, EUR: 3805, AED: 15294 },
    discounts: { INR: 0, USD: 0, GBP: 0, EUR: 0, AED: 0 },
  },
  {
    id: 23,
    slug: 'msc-renewable-energy-systems-engineering',
    name: 'M.Sc. in Renewable Energy Systems Engineering',
    months: 24,
    prices: { INR: 175000, USD: 4667, GBP: 3723, EUR: 4268, AED: 17157 },
    discounts: { INR: 0, USD: 0, GBP: 0, EUR: 0, AED: 0 },
  },
  {
    id: 24,
    slug: 'bsc-healthcare-management-informatics',
    name: 'B.Sc. in Healthcare Management & Clinical Informatics',
    months: 36,
    prices: { INR: 138000, USD: 3680, GBP: 2936, EUR: 3366, AED: 13529 },
    discounts: { INR: 0, USD: 0, GBP: 0, EUR: 0, AED: 0 },
  },
  {
    id: 25,
    slug: 'pg-diploma-public-health-epidemiology',
    name: 'PG Diploma in Public Health & Epidemiology',
    months: 12,
    prices: { INR: 89000, USD: 2373, GBP: 1894, EUR: 2171, AED: 8725 },
    discounts: { INR: 0, USD: 0, GBP: 0, EUR: 0, AED: 0 },
  },
  {
    id: 26,
    slug: 'med-digital-pedagogy-curriculum-design',
    name: 'Master of Education in Digital Pedagogy & Curriculum Design',
    months: 24,
    prices: { INR: 142000, USD: 3787, GBP: 3021, EUR: 3463, AED: 13922 },
    discounts: { INR: 0, USD: 0, GBP: 0, EUR: 0, AED: 0 },
  },
  {
    id: 27,
    slug: 'certificate-instructional-design-edtech',
    name: 'Professional Certificate in Instructional Design & EdTech',
    months: 6,
    prices: { INR: 42000, USD: 1120, GBP: 894, EUR: 1024, AED: 4118 },
    discounts: { INR: 0, USD: 0, GBP: 0, EUR: 0, AED: 0 },
  },
  {
    id: 28,
    slug: 'llm-corporate-technology-governance',
    name: "Master's Degree in Corporate & Technology Law",
    months: 24,
    prices: { INR: 168000, USD: 4480, GBP: 3574, EUR: 4098, AED: 16471 },
    discounts: { INR: 0, USD: 0, GBP: 0, EUR: 0, AED: 0 },
  },
  {
    id: 29,
    slug: 'diploma-compliance-regulatory-affairs',
    name: 'Diploma in Corporate Compliance & Regulatory Affairs',
    months: 12,
    prices: { INR: 78000, USD: 2080, GBP: 1660, EUR: 1902, AED: 7647 },
    discounts: { INR: 0, USD: 0, GBP: 0, EUR: 0, AED: 0 },
  },
];

const COUNTRY_TO_CURRENCY_MAP = {
  IN: 'INR',
  US: 'USD',
  GB: 'GBP',
  UK: 'GBP',
  AE: 'AED',
  EU: 'EUR',
  DE: 'EUR',
  FR: 'EUR',
  ES: 'EUR',
  IT: 'EUR',
  NL: 'EUR',
  IE: 'EUR',
  SG: 'USD',
  AU: 'USD',
  CA: 'USD',
  OTHER: 'USD',
};

const FEE_BY_ID = new Map(FEE_LIST_PROGRAMS.map((item) => [item.id, item]));
const FEE_BY_SLUG = new Map(FEE_LIST_PROGRAMS.map((item) => [item.slug, item]));

export function normalizeFeeCurrency(currencyOrCountry = 'USD') {
  const code = String(currencyOrCountry || 'USD').trim().toUpperCase();
  if (FIXED_FEE_CURRENCIES.includes(code)) return code;
  return COUNTRY_TO_CURRENCY_MAP[code] || 'USD';
}

export function getProgramFeeEntry(programIdOrCourse) {
  if (programIdOrCourse === null || programIdOrCourse === undefined) {
    return FEE_LIST_PROGRAMS[0];
  }
  if (typeof programIdOrCourse === 'object') {
    if (programIdOrCourse.slug && FEE_BY_SLUG.has(programIdOrCourse.slug)) {
      return FEE_BY_SLUG.get(programIdOrCourse.slug);
    }
    if (programIdOrCourse.programId !== undefined && FEE_BY_ID.has(Number(programIdOrCourse.programId))) {
      return FEE_BY_ID.get(Number(programIdOrCourse.programId));
    }
    if (programIdOrCourse.id !== undefined && FEE_BY_ID.has(Number(programIdOrCourse.id))) {
      return FEE_BY_ID.get(Number(programIdOrCourse.id));
    }
  }
  const asNum = Number(programIdOrCourse);
  if (!Number.isNaN(asNum) && FEE_BY_ID.has(asNum)) {
    return FEE_BY_ID.get(asNum);
  }
  const asStr = String(programIdOrCourse).trim().toLowerCase();
  return FEE_BY_SLUG.get(asStr) || FEE_LIST_PROGRAMS[0];
}

export function getFee(programId, currencyOrCountry = 'INR') {
  const entry = getProgramFeeEntry(programId);
  const currency = normalizeFeeCurrency(currencyOrCountry);
  return entry.prices[currency] ?? entry.prices.USD;
}

export function getMonthlyEmi(programId, currencyOrCountry = 'INR') {
  const entry = getProgramFeeEntry(programId);
  const fee = getFee(entry, currencyOrCountry);
  const months = Math.max(1, Number(entry.months) || 12);
  return Math.round(fee / months);
}

export function getProgramDiscount(programId, currencyOrCountry = 'INR') {
  const entry = getProgramFeeEntry(programId);
  const currency = normalizeFeeCurrency(currencyOrCountry);
  return entry.discounts?.[currency] ?? entry.discounts?.USD ?? 0;
}

const BUDGET_CAPS_BY_CURRENCY = {
  INR: [100000, 150000, 200000],
  USD: [2500, 4000, 5000],
  GBP: [2000, 3200, 4000],
  EUR: [2500, 3800, 4500],
  AED: [9000, 14000, 18000],
};

export function getBudgetThresholds(currencyOrCountry = 'INR') {
  const currency = normalizeFeeCurrency(currencyOrCountry);
  return BUDGET_CAPS_BY_CURRENCY[currency] || BUDGET_CAPS_BY_CURRENCY.USD;
}

export function getFeeListNotice(currency = 'USD') {
  const code = normalizeFeeCurrency(currency);
  return `Fees shown in ${code} from a fixed price list.`;
}
