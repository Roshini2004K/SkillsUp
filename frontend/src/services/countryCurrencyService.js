import { FIXED_FEE_CURRENCIES, normalizeFeeCurrency } from '../data/fees.config';

/**
 * Centralized country/currency registry, detection & Intl formatting helpers.
 */

export const CURRENCY_STORAGE_KEY = 'skillsup_currency_v1';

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
    code: 'EUR',
    name: 'Europe (Eurozone)',
    currency: 'EUR',
    symbol: '€',
    locale: 'en-IE',
    callingCode: '+49',
  },
  {
    code: 'AE',
    name: 'United Arab Emirates',
    currency: 'AED',
    symbol: 'AED',
    locale: 'en-AE',
    callingCode: '+971',
  },
];

// Keep alias 'EU' mapped cleanly to EUR config for backwards compatibility with stored accounts
const EU_ALIAS = { ...SUPPORTED_COUNTRIES[3], code: 'EU' };

export const DEFAULT_COUNTRY_CODE = 'US';
export const DEFAULT_CURRENCY = 'USD';

const COUNTRY_BY_CODE = {
  ...Object.fromEntries(SUPPORTED_COUNTRIES.map((item) => [item.code, item])),
  EU: EU_ALIAS,
  SG: { ...SUPPORTED_COUNTRIES[1], code: 'SG', name: 'Singapore' },
  AU: { ...SUPPORTED_COUNTRIES[1], code: 'AU', name: 'Australia' },
  CA: { ...SUPPORTED_COUNTRIES[1], code: 'CA', name: 'Canada' },
  OTHER: { ...SUPPORTED_COUNTRIES[1], code: 'OTHER', name: 'Other Country (USD International)' },
};

const COUNTRY_BY_CURRENCY = {
  INR: COUNTRY_BY_CODE.IN,
  USD: COUNTRY_BY_CODE.US,
  GBP: COUNTRY_BY_CODE.GB,
  EUR: COUNTRY_BY_CODE.EUR,
  AED: COUNTRY_BY_CODE.AE,
};

const EUROPEAN_REGION_CODES = new Set([
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR',
  'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL',
  'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'CH', 'NO', 'IS',
]);

export function readSavedCurrency() {
  if (typeof window === 'undefined') return null;
  try {
    const saved = window.localStorage.getItem(CURRENCY_STORAGE_KEY);
    if (saved && FIXED_FEE_CURRENCIES.includes(saved.toUpperCase())) {
      return saved.toUpperCase();
    }
  } catch {
    // Ignore storage read blocks
  }
  return null;
}

export function saveCurrencyPreference(currency) {
  const normalized = normalizeFeeCurrency(currency);
  if (typeof window === 'undefined') return normalized;
  try {
    window.localStorage.setItem(CURRENCY_STORAGE_KEY, normalized);
  } catch {
    // Ignore storage write blocks
  }
  return normalized;
}

export function detectCurrencyByEnvironment() {
  if (typeof window === 'undefined') return DEFAULT_CURRENCY;

  // 1. Saved user choice in localStorage
  const saved = readSavedCurrency();
  if (saved) return saved;

  // 2. Timezone detection
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz === 'Asia/Kolkata' || tz === 'Asia/Calcutta') return 'INR';
    if (tz === 'Europe/London') return 'GBP';
    if (tz === 'Asia/Dubai') return 'AED';
    if (tz.startsWith('Europe/')) return 'EUR';
  } catch {
    // Continue to language fallback
  }

  // 3. navigator.language / navigator.languages region detection
  try {
    const langs = Array.isArray(navigator.languages) && navigator.languages.length > 0
      ? navigator.languages
      : [navigator.language].filter(Boolean);

    for (const lang of langs) {
      const parts = String(lang).split(/[-_]/);
      const region = parts.length > 1 ? parts[parts.length - 1].toUpperCase() : '';
      if (region === 'IN') return 'INR';
      if (region === 'GB' || region === 'UK') return 'GBP';
      if (region === 'AE') return 'AED';
      if (EUROPEAN_REGION_CODES.has(region)) return 'EUR';
      if (region === 'US') return 'USD';
    }
  } catch {
    // Continue to USD default
  }

  // 4. Fallback
  return DEFAULT_CURRENCY;
}

export function getCountryConfig(countryOrCurrency = DEFAULT_CURRENCY) {
  if (COUNTRY_BY_CODE[countryOrCurrency]) {
    return COUNTRY_BY_CODE[countryOrCurrency];
  }
  const currency = normalizeFeeCurrency(countryOrCurrency);
  return COUNTRY_BY_CURRENCY[currency] || COUNTRY_BY_CODE[DEFAULT_COUNTRY_CODE];
}

export function getCurrencyConfig(currencyOrCountry = DEFAULT_CURRENCY) {
  return getCountryConfig(currencyOrCountry);
}

/**
 * Formats an explicit amount using Intl.NumberFormat for the resolved locale (uses en-IN for INR).
 */
export function formatCurrencyAmount(amount, currencyOrCountry = DEFAULT_CURRENCY) {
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

export function listSupportedCurrencies() {
  return FIXED_FEE_CURRENCIES.map((code) => COUNTRY_BY_CURRENCY[code]);
}
