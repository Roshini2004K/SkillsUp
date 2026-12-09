import { getCountryConfig } from './countryCurrencyService';

/**
 * Independent static demo pricing per course slug and market currency.
 * Zero automatic currency exchange conversion; Admin Fee Configuration can override entries.
 */
export const STATIC_COURSE_MARKET_PRICES = {
  'executive-mba-business-administration': {
    INR: { totalFee: 180000, discount: 15000, registrationCharge: 0 },
    USD: { totalFee: 4800, discount: 400, registrationCharge: 0 },
    GBP: { totalFee: 3850, discount: 300, registrationCharge: 0 },
    AED: { totalFee: 17500, discount: 1500, registrationCharge: 0 },
    EUR: { totalFee: 4400, discount: 350, registrationCharge: 0 },
    SGD: { totalFee: 6200, discount: 500, registrationCharge: 0 },
    AUD: { totalFee: 6900, discount: 550, registrationCharge: 0 },
    CAD: { totalFee: 6400, discount: 500, registrationCharge: 0 },
  },
  'mba-digital-finance-fintech': {
    INR: { totalFee: 195000, discount: 15000, registrationCharge: 0 },
    USD: { totalFee: 5100, discount: 350, registrationCharge: 0 },
    GBP: { totalFee: 4100, discount: 300, registrationCharge: 0 },
    AED: { totalFee: 18800, discount: 1200, registrationCharge: 0 },
    EUR: { totalFee: 4700, discount: 350, registrationCharge: 0 },
    SGD: { totalFee: 6600, discount: 450, registrationCharge: 0 },
    AUD: { totalFee: 7300, discount: 500, registrationCharge: 0 },
    CAD: { totalFee: 6800, discount: 450, registrationCharge: 0 },
  },
  'pg-diploma-data-analytics': {
    INR: { totalFee: 115000, discount: 10000, registrationCharge: 0 },
    USD: { totalFee: 2950, discount: 250, registrationCharge: 0 },
    GBP: { totalFee: 2350, discount: 200, registrationCharge: 0 },
    AED: { totalFee: 10800, discount: 800, registrationCharge: 0 },
    EUR: { totalFee: 2700, discount: 200, registrationCharge: 0 },
    SGD: { totalFee: 3900, discount: 300, registrationCharge: 0 },
    AUD: { totalFee: 4300, discount: 350, registrationCharge: 0 },
    CAD: { totalFee: 3950, discount: 300, registrationCharge: 0 },
  },
  'mba-business-analytics-ai': {
    INR: { totalFee: 210000, discount: 20000, registrationCharge: 0 },
    USD: { totalFee: 5400, discount: 450, registrationCharge: 0 },
    GBP: { totalFee: 4300, discount: 350, registrationCharge: 0 },
    AED: { totalFee: 19800, discount: 1500, registrationCharge: 0 },
    EUR: { totalFee: 4950, discount: 400, registrationCharge: 0 },
    SGD: { totalFee: 7100, discount: 550, registrationCharge: 0 },
    AUD: { totalFee: 7800, discount: 600, registrationCharge: 0 },
    CAD: { totalFee: 7200, discount: 550, registrationCharge: 0 },
  },
  'mba-marketing-brand-strategy': {
    INR: { totalFee: 165000, discount: 10000, registrationCharge: 0 },
    USD: { totalFee: 4300, discount: 300, registrationCharge: 0 },
    GBP: { totalFee: 3450, discount: 250, registrationCharge: 0 },
    AED: { totalFee: 15800, discount: 1000, registrationCharge: 0 },
    EUR: { totalFee: 3950, discount: 300, registrationCharge: 0 },
    SGD: { totalFee: 5600, discount: 400, registrationCharge: 0 },
    AUD: { totalFee: 6200, discount: 450, registrationCharge: 0 },
    CAD: { totalFee: 5800, discount: 400, registrationCharge: 0 },
  },
  'mba-human-resource-management': {
    INR: { totalFee: 145000, discount: 10000, registrationCharge: 0 },
    USD: { totalFee: 3900, discount: 300, registrationCharge: 0 },
    GBP: { totalFee: 3100, discount: 200, registrationCharge: 0 },
    AED: { totalFee: 14200, discount: 900, registrationCharge: 0 },
    EUR: { totalFee: 3600, discount: 250, registrationCharge: 0 },
    SGD: { totalFee: 5100, discount: 350, registrationCharge: 0 },
    AUD: { totalFee: 5600, discount: 400, registrationCharge: 0 },
    CAD: { totalFee: 5200, discount: 350, registrationCharge: 0 },
  },
  'pg-diploma-financial-management': {
    INR: { totalFee: 95000, discount: 5000, registrationCharge: 0 },
    USD: { totalFee: 2450, discount: 200, registrationCharge: 0 },
    GBP: { totalFee: 1950, discount: 150, registrationCharge: 0 },
    AED: { totalFee: 8900, discount: 600, registrationCharge: 0 },
    EUR: { totalFee: 2250, discount: 150, registrationCharge: 0 },
    SGD: { totalFee: 3250, discount: 250, registrationCharge: 0 },
    AUD: { totalFee: 3600, discount: 250, registrationCharge: 0 },
    CAD: { totalFee: 3300, discount: 250, registrationCharge: 0 },
  },
  'pg-diploma-digital-marketing': {
    INR: { totalFee: 75000, discount: 5000, registrationCharge: 0 },
    USD: { totalFee: 1950, discount: 150, registrationCharge: 0 },
    GBP: { totalFee: 1550, discount: 100, registrationCharge: 0 },
    AED: { totalFee: 7200, discount: 500, registrationCharge: 0 },
    EUR: { totalFee: 1800, discount: 150, registrationCharge: 0 },
    SGD: { totalFee: 2600, discount: 200, registrationCharge: 0 },
    AUD: { totalFee: 2850, discount: 200, registrationCharge: 0 },
    CAD: { totalFee: 2650, discount: 200, registrationCharge: 0 },
  },
  'mba-information-technology-management': {
    INR: { totalFee: 185000, discount: 15000, registrationCharge: 0 },
    USD: { totalFee: 4900, discount: 350, registrationCharge: 0 },
    GBP: { totalFee: 3900, discount: 300, registrationCharge: 0 },
    AED: { totalFee: 18000, discount: 1200, registrationCharge: 0 },
    EUR: { totalFee: 4500, discount: 350, registrationCharge: 0 },
    SGD: { totalFee: 6400, discount: 450, registrationCharge: 0 },
    AUD: { totalFee: 7100, discount: 500, registrationCharge: 0 },
    CAD: { totalFee: 6600, discount: 450, registrationCharge: 0 },
  },
  'pg-diploma-cloud-devops': {
    INR: { totalFee: 125000, discount: 10000, registrationCharge: 0 },
    USD: { totalFee: 3200, discount: 250, registrationCharge: 0 },
    GBP: { totalFee: 2550, discount: 200, registrationCharge: 0 },
    AED: { totalFee: 11700, discount: 900, registrationCharge: 0 },
    EUR: { totalFee: 2950, discount: 200, registrationCharge: 0 },
    SGD: { totalFee: 4250, discount: 300, registrationCharge: 0 },
    AUD: { totalFee: 4650, discount: 350, registrationCharge: 0 },
    CAD: { totalFee: 4300, discount: 300, registrationCharge: 0 },
  },
};

/**
 * Resolves static market fee record for a course in the student's selected country,
 * applying any Admin fee override if stored in the localStorage DB.
 */
export function resolveCoursePricing(course, countryCode = 'IN', pricingOverrides = {}) {
  const country = getCountryConfig(countryCode);
  const currency = country.currency;
  const slug = course?.slug;

  const baseForCourse =
    (slug && STATIC_COURSE_MARKET_PRICES[slug]?.[currency]) ||
    (slug && STATIC_COURSE_MARKET_PRICES[slug]?.USD) || {
      totalFee: currency === 'INR' ? Number(course?.fee || 150000) : 3500,
      discount: 0,
      registrationCharge: 0,
    };

  const override = pricingOverrides?.[`${slug}:${currency}`];
  const totalFee = Number(override?.totalFee ?? baseForCourse.totalFee);
  const discount = Math.max(0, Number(override?.discount ?? baseForCourse.discount ?? 0));
  const registrationCharge = Math.max(
    0,
    Number(override?.registrationCharge ?? baseForCourse.registrationCharge ?? 0)
  );
  const netPayable = Math.max(0, totalFee - discount + registrationCharge);
  const months = Math.max(1, Number(course?.months || 12));
  const monthlyEmi = Math.round(totalFee / months);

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
  };
}
