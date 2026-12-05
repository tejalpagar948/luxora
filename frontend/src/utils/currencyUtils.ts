import type { CurrencyInfo, SupportedCurrencyCode } from '../types/currency';

export const BASE_CURRENCY: SupportedCurrencyCode = 'USD';

export const SUPPORTED_CURRENCIES: Record<SupportedCurrencyCode, CurrencyInfo> = {
  INR: {
    code: 'INR',
    name: 'Indian Rupee',
    symbol: '₹',
    flag: '🇮🇳',
    countryCode: 'IN',
    countryName: 'India',
    decimals: 0,
  },
  USD: {
    code: 'USD',
    name: 'US Dollar',
    symbol: '$',
    flag: '🇺🇸',
    countryCode: 'US',
    countryName: 'United States',
    decimals: 2,
  },
  EUR: {
    code: 'EUR',
    name: 'Euro',
    symbol: '€',
    flag: '🇪🇺',
    countryCode: 'EU',
    countryName: 'European Union',
    decimals: 2,
  },
  GBP: {
    code: 'GBP',
    name: 'British Pound',
    symbol: '£',
    flag: '🇬🇧',
    countryCode: 'GB',
    countryName: 'United Kingdom',
    decimals: 2,
  },
  AED: {
    code: 'AED',
    name: 'UAE Dirham',
    symbol: 'AED ',
    flag: '🇦🇪',
    countryCode: 'AE',
    countryName: 'United Arab Emirates',
    decimals: 2,
  },
  CAD: {
    code: 'CAD',
    name: 'Canadian Dollar',
    symbol: 'CA$',
    flag: '🇨🇦',
    countryCode: 'CA',
    countryName: 'Canada',
    decimals: 2,
  },
  AUD: {
    code: 'AUD',
    name: 'Australian Dollar',
    symbol: 'AU$',
    flag: '🇦🇺',
    countryCode: 'AU',
    countryName: 'Australia',
    decimals: 2,
  },
  JPY: {
    code: 'JPY',
    name: 'Japanese Yen',
    symbol: '¥',
    flag: '🇯🇵',
    countryCode: 'JP',
    countryName: 'Japan',
    decimals: 0,
  },
  SGD: {
    code: 'SGD',
    name: 'Singapore Dollar',
    symbol: 'SG$',
    flag: '🇸🇬',
    countryCode: 'SG',
    countryName: 'Singapore',
    decimals: 2,
  },
  SAR: {
    code: 'SAR',
    name: 'Saudi Riyal',
    symbol: 'SAR ',
    flag: '🇸🇦',
    countryCode: 'SA',
    countryName: 'Saudi Arabia',
    decimals: 2,
  },
  CHF: {
    code: 'CHF',
    name: 'Swiss Franc',
    symbol: 'CHF ',
    flag: '🇨🇭',
    countryCode: 'CH',
    countryName: 'Switzerland',
    decimals: 2,
  },
  CNY: {
    code: 'CNY',
    name: 'Chinese Yuan',
    symbol: '¥',
    flag: '🇨🇳',
    countryCode: 'CN',
    countryName: 'China',
    decimals: 2,
  },
  NZD: {
    code: 'NZD',
    name: 'New Zealand Dollar',
    symbol: 'NZ$',
    flag: '🇳🇿',
    countryCode: 'NZ',
    countryName: 'New Zealand',
    decimals: 2,
  },
  KWD: {
    code: 'KWD',
    name: 'Kuwaiti Dinar',
    symbol: 'KD ',
    flag: '🇰🇼',
    countryCode: 'KW',
    countryName: 'Kuwait',
    decimals: 3,
  },
  QAR: {
    code: 'QAR',
    name: 'Qatari Riyal',
    symbol: 'QR ',
    flag: '🇶🇦',
    countryCode: 'QA',
    countryName: 'Qatar',
    decimals: 2,
  },
};

// Map ISO-2 country codes to supported currency codes
export const COUNTRY_TO_CURRENCY_MAP: Record<string, SupportedCurrencyCode> = {
  IN: 'INR',
  US: 'USD',
  GB: 'GBP',
  AE: 'AED',
  CA: 'CAD',
  AU: 'AUD',
  JP: 'JPY',
  SG: 'SGD',
  SA: 'SAR',
  CH: 'CHF',
  CN: 'CNY',
  NZ: 'NZD',
  KW: 'KWD',
  QA: 'QAR',

  // Eurozone countries
  DE: 'EUR',
  FR: 'EUR',
  IT: 'EUR',
  ES: 'EUR',
  NL: 'EUR',
  BE: 'EUR',
  PT: 'EUR',
  IE: 'EUR',
  AT: 'EUR',
  GR: 'EUR',
  FI: 'EUR',
  LU: 'EUR',
  CY: 'EUR',
  EE: 'EUR',
  LV: 'EUR',
  LT: 'EUR',
  MT: 'EUR',
  SK: 'EUR',
  SI: 'EUR',
  EU: 'EUR',
};

// Realistic fallback rates (1 USD = x target currency)
export const FALLBACK_RATES: Record<SupportedCurrencyCode, number> = {
  USD: 1,
  INR: 86.8,
  EUR: 0.92,
  GBP: 0.79,
  AED: 3.6725,
  CAD: 1.38,
  AUD: 1.54,
  JPY: 153.2,
  SGD: 1.34,
  SAR: 3.75,
  CHF: 0.88,
  CNY: 7.24,
  NZD: 1.68,
  KWD: 0.31,
  QAR: 3.64,
};

const CACHE_KEYS = {
  CURRENCY: 'luxora_selected_currency',
  COUNTRY: 'luxora_detected_country',
  RATES: 'luxora_exchange_rates',
  RATES_TIMESTAMP: 'luxora_rates_timestamp',
};

const CACHE_EXPIRY_MS = 6 * 60 * 60 * 1000; // 6 hours

/**
 * Fallback detection using browser timezone
 */
export const detectCountryFromTimezone = (): string => {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz.includes('Kolkata') || tz.includes('Calcutta')) return 'IN';
    if (tz.includes('Dubai')) return 'AE';
    if (tz.includes('London')) return 'GB';
    if (tz.includes('New_York') || tz.includes('Los_Angeles') || tz.includes('Chicago') || tz.includes('Denver')) return 'US';
    if (tz.includes('Toronto') || tz.includes('Vancouver') || tz.includes('Montreal')) return 'CA';
    if (tz.includes('Sydney') || tz.includes('Melbourne') || tz.includes('Brisbane')) return 'AU';
    if (tz.includes('Tokyo')) return 'JP';
    if (tz.includes('Singapore')) return 'SG';
    if (tz.includes('Riyadh')) return 'SA';
    if (tz.includes('Zurich')) return 'CH';
    if (tz.includes('Shanghai') || tz.includes('Beijing')) return 'CN';
    if (tz.includes('Auckland')) return 'NZ';
    if (tz.includes('Kuwait')) return 'KW';
    if (tz.includes('Qatar')) return 'QA';
    if (tz.startsWith('Europe/')) return 'DE'; // Eurozone
  } catch {
    // ignore
  }

  // Fallback to language locale (e.g. en-IN -> IN)
  try {
    const lang = navigator.language || '';
    const parts = lang.split('-');
    if (parts.length > 1 && parts[1].length === 2) {
      return parts[1].toUpperCase();
    }
  } catch {
    // ignore
  }

  return 'US';
};

/**
 * Detect user country via Geo-IP with timeout and timezone fallback
 */
export const detectUserCountry = async (): Promise<string> => {
  // First check cached country
  const cachedCountry = localStorage.getItem(CACHE_KEYS.COUNTRY);
  if (cachedCountry) {
    return cachedCountry;
  }

  // Fast timeout promise
  const timeout = (ms: number) => new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), ms));

  try {
    // Primary API: api.country.is (fast, HTTPS, CORS open)
    const res = await Promise.race([
      fetch('https://api.country.is/'),
      timeout(2500),
    ]) as Response;

    if (res.ok) {
      const data = await res.json();
      if (data?.country && typeof data.country === 'string') {
        const countryCode = data.country.toUpperCase();
        localStorage.setItem(CACHE_KEYS.COUNTRY, countryCode);
        return countryCode;
      }
    }
  } catch {
    // try secondary API
  }

  try {
    // Secondary API: ipapi.co
    const res = await Promise.race([
      fetch('https://ipapi.co/json/'),
      timeout(2500),
    ]) as Response;

    if (res.ok) {
      const data = await res.json();
      if (data?.country_code) {
        const countryCode = data.country_code.toUpperCase();
        localStorage.setItem(CACHE_KEYS.COUNTRY, countryCode);
        return countryCode;
      }
    }
  } catch {
    // Fallback to timezone
  }

  const tzCountry = detectCountryFromTimezone();
  localStorage.setItem(CACHE_KEYS.COUNTRY, tzCountry);
  return tzCountry;
};

/**
 * Fetch live exchange rates relative to USD
 */
export const fetchExchangeRates = async (): Promise<Record<SupportedCurrencyCode, number>> => {
  // Check cached rates
  try {
    const cachedRatesStr = localStorage.getItem(CACHE_KEYS.RATES);
    const cachedTimestamp = localStorage.getItem(CACHE_KEYS.RATES_TIMESTAMP);

    if (cachedRatesStr && cachedTimestamp) {
      const timestamp = parseInt(cachedTimestamp, 10);
      if (Date.now() - timestamp < CACHE_EXPIRY_MS) {
        const cachedRates = JSON.parse(cachedRatesStr);
        return { ...FALLBACK_RATES, ...cachedRates };
      }
    }
  } catch {
    // continue to fetch
  }

  try {
    const res = await fetch('https://open.er-api.com/v6/latest/USD');
    if (res.ok) {
      const data = await res.json();
      if (data?.result === 'success' && data.rates) {
        const rates: Partial<Record<SupportedCurrencyCode, number>> = {};
        (Object.keys(SUPPORTED_CURRENCIES) as SupportedCurrencyCode[]).forEach((code) => {
          if (data.rates[code] && typeof data.rates[code] === 'number') {
            rates[code] = data.rates[code];
          } else {
            rates[code] = FALLBACK_RATES[code];
          }
        });

        const merged = { ...FALLBACK_RATES, ...rates };
        localStorage.setItem(CACHE_KEYS.RATES, JSON.stringify(merged));
        localStorage.setItem(CACHE_KEYS.RATES_TIMESTAMP, Date.now().toString());
        return merged;
      }
    }
  } catch (err) {
    console.warn('Could not fetch live exchange rates, using fallback:', err);
  }

  return FALLBACK_RATES;
};

/**
 * Map country code to supported currency code
 */
export const getCurrencyForCountry = (countryCode: string): SupportedCurrencyCode => {
  const code = (countryCode || '').toUpperCase();
  if (COUNTRY_TO_CURRENCY_MAP[code]) {
    return COUNTRY_TO_CURRENCY_MAP[code];
  }
  return 'USD';
};

/**
 * Convert USD base price to target currency amount
 */
export const convertUSDAmount = (
  usdAmount: number,
  targetCurrency: SupportedCurrencyCode,
  rates: Record<SupportedCurrencyCode, number>
): number => {
  if (typeof usdAmount !== 'number' || isNaN(usdAmount)) return 0;
  const rate = rates[targetCurrency] || FALLBACK_RATES[targetCurrency] || 1;
  return usdAmount * rate;
};

/**
 * Format converted price with currency symbol and appropriate decimal places
 */
export const formatCurrencyAmount = (
  usdAmount: number,
  targetCurrency: SupportedCurrencyCode,
  rates: Record<SupportedCurrencyCode, number>,
  options: { showCode?: boolean; roundDecimals?: boolean } = {}
): string => {
  if (typeof usdAmount !== 'number' || isNaN(usdAmount)) {
    return `${SUPPORTED_CURRENCIES[targetCurrency]?.symbol || '$'}0.00`;
  }

  const converted = convertUSDAmount(usdAmount, targetCurrency, rates);
  const info = SUPPORTED_CURRENCIES[targetCurrency] || SUPPORTED_CURRENCIES.USD;

  // Decide decimal places: e.g. for INR or JPY, we can use 0 decimals for clean luxury pricing or 2
  const decimals = options.roundDecimals !== undefined
    ? (options.roundDecimals ? 0 : info.decimals)
    : info.decimals;

  // Format with Intl.NumberFormat for correct commas
  const formattedNumber = converted.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  const formatted = `${info.symbol}${formattedNumber}`;

  if (options.showCode) {
    return `${formatted} ${info.code}`;
  }

  return formatted;
};
