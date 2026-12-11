import {
  FIELD_META,
  getSemesterCurriculum,
} from '../data/programs';
import {
  getFee,
  getFeeListNotice,
  getMonthlyEmi,
  normalizeFeeCurrency,
} from '../data/fees.config';
import { formatCurrencyAmount } from '../services/countryCurrencyService';

/**
 * Generates and downloads a plain-text course brochure built strictly from
 * verified course and fixed-fee records. Throws if program data or browser APIs fail.
 */
export function downloadCourseBrochure(program, currencyOrCountry = 'USD') {
  if (!program) {
    throw new Error('Course record is unavailable for download.');
  }

  const currency = normalizeFeeCurrency(currencyOrCountry);
  const totalFee = getFee(program, currency);
  const monthlyEmi = getMonthlyEmi(program, currency);
  const fieldMeta = FIELD_META[program.field] || FIELD_META.Management;
  const semesters = getSemesterCurriculum(program);

  const lines = [
    `${program.title}`,
    `Offered by ${program.university} via SkillsPath`,
    `============================================================`,
    ``,
    `Level: ${program.level} (${program.degree})`,
    `Specialization: ${program.field}`,
    `Duration: ${program.months} months`,
    `Learning Mode: ${program.hybrid ? 'Online or Hybrid' : 'Online'}`,
    `Total Fee: ${formatCurrencyAmount(totalFee, currency)} (${currency})`,
    `0% EMI: ${formatCurrencyAmount(monthlyEmi, currency)} / month (${program.months} instalments, 0% interest)`,
    `${getFeeListNotice(currency)}`,
    ``,
    `Overview:`,
    `${program.tagline}`,
    `${fieldMeta.whoFor}`,
    ``,
    `Curriculum Highlights:`,
    ...fieldMeta.learn.map((item, i) => `  0${i + 1}. ${item}`),
    ``,
    `Semester-wise Structure:`,
    ...semesters.map(
      (sem) => `  ${sem.semester} (${sem.title}): ${(sem.modules || []).join(', ')}`
    ),
    ``,
    `Career Paths:`,
    `  ${fieldMeta.jobs.join(' | ')}`,
    ``,
    `Eligibility:`,
    `${fieldMeta.eligibility}`,
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  try {
    const link = document.createElement('a');
    const slug =
      program.slug ||
      program.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    link.href = url;
    link.download = `skillspath-${slug}-brochure.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } finally {
    URL.revokeObjectURL(url);
  }
}
