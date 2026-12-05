export interface CurrencyInfo {
  code: string;
  name: string;
  symbol: string;
  flag: string;
  countryCode: string;
  countryName: string;
  decimals: number;
}

export type SupportedCurrencyCode =
  | 'USD'
  | 'INR'
  | 'EUR'
  | 'GBP'
  | 'AED'
  | 'CAD'
  | 'AUD'
  | 'JPY'
  | 'SGD'
  | 'SAR'
  | 'CHF'
  | 'CNY'
  | 'NZD'
  | 'KWD'
  | 'QAR';
