// Derived program fees and 0% EMI financing calculator config.
// Reads directly from PROGRAMS so cards, table, detail view, and form stay 100% consistent.

import {
  EMI_TENURES,
  PROGRAMS,
  computeMonthlyEmi,
  computeTotalPayable,
  formatINR,
} from './programs';

export { computeMonthlyEmi, computeTotalPayable, formatINR };

export const FEES_HEADER = {
  eyebrow: 'Fees and financing',
  title: 'Transparent tuition with 0% monthly plans',
  subtitle:
    'Every fee includes live faculty classes, recorded lectures, digital study resources, and 12 months of career support.',
};

// First 8 programs derived directly from the single PROGRAMS catalog
export const FEE_PROGRAMS = PROGRAMS.slice(0, 8).map((program) => ({
  id: program.id,
  name: program.title,
  durationMonths: program.months,
  totalFee: program.fee,
  monthlyEmi: computeMonthlyEmi(program.fee, program.months),
}));

const allFees = PROGRAMS.map((p) => p.fee);
const minProgramFee = Math.min(...allFees);
const maxProgramFee = Math.max(...allFees);

export const CALCULATOR_CONFIG = {
  heading: 'Monthly instalment estimator',
  subheading: 'Adjust tuition and tenure to preview your 0% interest plan.',
  minFee: minProgramFee,
  maxFee: Math.ceil(maxProgramFee / 10000) * 10000,
  step: 5000,
  defaultFee: PROGRAMS[0].fee,
  defaultTenure: PROGRAMS[0].months,
  tenures: EMI_TENURES,
  interestLabel: '0% (No-cost EMI · Sample)',
  ctaLabel: 'Explore scholarships & aid',
  ctaHref: '/scholarships',
};

export const FEES_FOOTNOTE =
  'Merit and early-applicant scholarships of up to 15% and women-in-leadership grants are available for eligible learners. Refund requests follow our published 14-day university refund policy. All program names and fees shown above are sample figures.';
