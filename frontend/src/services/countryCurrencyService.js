/**
 * Centralized country and currency registry.
 * Country code on each student profile dictates formatting without FX math.
 */

export const SUPPORTED_COUNTRIES = [
  {
    code: 'IN',
    name: 'India',
    currency: 'INR',
    symbol: '₹',
    locale: 'en-IN',
    callingCode: '+91',
  },
  {
    code: 'US',
    name: 'United States',
    currency: 'USD',
    symbol: '$',
    locale: 'en-US',
    callingCode: '+1',
  },
  {
    code: 'GB',
    name: 'United Kingdom',
    currency: 'GBP',
    symbol: '£',
    locale: 'en-GB',
    callingCode: '+44',
  },
  {
    code: 'AE',
    name: 'United Arab Emirates',
    currency: 'AED',
    symbol: 'د.إ',
    locale: 'en-AE',
    callingCode: '+971',
  },
  {
    code: 'EU',
    name: 'Eurozone (EU)',
    currency: 'EUR',
    symbol: '€',
    locale: 'en-IE',
    callingCode: '+49',
  },
  {
    code: 'SG',
    name: 'Singapore',
    currency: 'SGD',
    symbol: 'S$',
    locale: 'en-SG',
    callingCode: '+65',
  },
  {
    code: 'AU',
    name: 'Australia',
    currency: 'AUD',
    symbol: 'A$',
    locale: 'en-AU',
    callingCode: '+61',
  },
  {
    code: 'CA',
    name: 'Canada',
    currency: 'CAD',
    symbol: 'C$',
    locale: 'en-CA',
    callingCode: '+1',
  },
  {
    code: 'OTHER',
    name: 'Other Country (USD International)',
    currency: 'USD',
    symbol: '$',
    locale: 'en-US',
    callingCode: '+1',
  },
];

export const DEFAULT_COUNTRY_CODE = 'IN';

const COUNTRY_BY_CODE = Object.fromEntries(
  SUPPORTED_COUNTRIES.map((item) => [item.code, item])
);

const COUNTRY_BY_CURRENCY = {
  INR: COUNTRY_BY_CODE.IN,
  USD: COUNTRY_BY_CODE.US,
  GBP: COUNTRY_BY_CODE.GB,
  AED: COUNTRY_BY_CODE.AE,
  EUR: COUNTRY_BY_CODE.EU,
  SGD: COUNTRY_BY_CODE.SG,
  AUD: COUNTRY_BY_CODE.AU,
  CAD: COUNTRY_BY_CODE.CA,
};

export function getCountryConfig(countryCode = DEFAULT_COUNTRY_CODE) {
  return COUNTRY_BY_CODE[countryCode] || COUNTRY_BY_CODE[DEFAULT_COUNTRY_CODE];
}

export function getCurrencyConfig(currencyOrCountry = 'INR') {
  if (COUNTRY_BY_CODE[currencyOrCountry]) {
    return COUNTRY_BY_CODE[currencyOrCountry];
  }
  return COUNTRY_BY_CURRENCY[currencyOrCountry] || COUNTRY_BY_CODE[DEFAULT_COUNTRY_CODE];
}

/**
 * Formats an explicit amount using Intl.NumberFormat for the resolved market config.
 */
export function formatCurrencyAmount(amount, currencyOrCountry = 'IN') {
  const cfg = getCurrencyConfig(currencyOrCountry);
  const value = Math.round(Number(amount) || 0);
  try {
    return new Intl.NumberFormat(cfg.locale, {
      style: 'currency',
      currency: cfg.currency,
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return `${cfg.symbol}${value.toLocaleString('en-US')}`;
  }
}

export function listSupportedCountries() {
  return SUPPORTED_COUNTRIES;
}
