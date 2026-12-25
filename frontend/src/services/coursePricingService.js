import {
  getFee,
  getMonthlyEmi,
  getProgramDiscount,
  getProgramFeeEntry,
} from '../data/fees.config';
import { getCountryConfig } from './countryCurrencyService';

/**
 * Resolves fixed market fee record from fees.config.js for a course in the active currency/country,
 * applying any Admin fee override if stored in the localStorage DB.
 */
export function resolveCoursePricing(course, countryOrCurrency = 'USD', pricingOverrides = {}) {
  const country = getCountryConfig(countryOrCurrency);
  const currency = country.currency;
  const entry = getProgramFeeEntry(course);
  const hasExactScheduleEntry = Boolean(course?.slug && entry?.slug === course.slug);
  const slug = course?.slug || entry.slug;

  const override = pricingOverrides?.[`${slug}:${currency}`];
  let defaultFee = 0;
  let defaultDiscount = 0;

  if (hasExactScheduleEntry) {
    defaultFee = getFee(entry, currency);
    defaultDiscount = getProgramDiscount(entry, currency);
  } else if (currency === 'INR') {
    defaultFee = Math.max(0, Number(course?.feeInr ?? course?.fee ?? 0));
  } else if (course?.pricing?.[currency] !== undefined) {
    defaultFee = Math.max(0, Number(course.pricing[currency] || 0));
  }

  const totalFee = Number(override?.totalFee ?? defaultFee);
  const discount = Math.max(0, Number(override?.discount ?? defaultDiscount));
  const registrationCharge = Math.max(0, Number(override?.registrationCharge ?? 0));
  const netPayable = Math.max(0, totalFee - discount + registrationCharge);
  const months = Math.max(1, Number(course?.months ?? entry.months ?? 12));
  const monthlyEmi =
    override?.totalFee || !hasExactScheduleEntry
      ? Math.round(totalFee / months)
      : getMonthlyEmi(entry, currency);

  return {
    countryCode: country.code,
    countryName: country.name,
    currency,
    locale: country.locale,
    symbol: country.symbol,
    totalFee,
    discount,
    registrationCharge,
    netPayable,
    monthlyEmi,
    months,
    feeAvailable: totalFee > 0,
  };
}
