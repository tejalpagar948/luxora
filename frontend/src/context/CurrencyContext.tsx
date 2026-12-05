import React, { createContext, useContext, useEffect, useState, useMemo, useCallback } from 'react';
import type { CurrencyInfo, SupportedCurrencyCode } from '../types/currency';
import {
  BASE_CURRENCY,
  SUPPORTED_CURRENCIES,
  FALLBACK_RATES,
  detectUserCountry,
  fetchExchangeRates,
  getCurrencyForCountry,
  convertUSDAmount,
  formatCurrencyAmount,
} from '../utils/currencyUtils';

interface CurrencyContextType {
  currency: SupportedCurrencyCode;
  country: string;
  currencyInfo: CurrencyInfo;
  rates: Record<SupportedCurrencyCode, number>;
  isLoading: boolean;
  isAutoDetected: boolean;
  setCurrency: (code: SupportedCurrencyCode) => void;
  setCountry: (countryCode: string) => void;
  convertPrice: (usdPrice: number) => number;
  formatPrice: (usdPrice: number, options?: { showCode?: boolean; roundDecimals?: boolean }) => string;
  supportedCurrencies: CurrencyInfo[];
  baseCurrency: SupportedCurrencyCode;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

const LOCAL_STORAGE_CURRENCY_KEY = 'luxora_selected_currency';
const LOCAL_STORAGE_AUTO_KEY = 'luxora_is_auto_detected';

export const CurrencyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currency, setCurrencyState] = useState<SupportedCurrencyCode>('USD');
  const [country, setCountryState] = useState<string>('US');
  const [rates, setRates] = useState<Record<SupportedCurrencyCode, number>>(FALLBACK_RATES);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isAutoDetected, setIsAutoDetected] = useState<boolean>(true);

  // Initialize: load rates & detect country
  useEffect(() => {
    let isMounted = true;

    const initCurrency = async () => {
      setIsLoading(true);

      // 1. Fetch live rates (or load cached)
      try {
        const liveRates = await fetchExchangeRates();
        if (isMounted) {
          setRates(liveRates);
        }
      } catch (err) {
        console.error('Error loading rates:', err);
      }

      // 2. Check if user already manually selected currency
      const savedCurrency = localStorage.getItem(LOCAL_STORAGE_CURRENCY_KEY) as SupportedCurrencyCode;
      const isAuto = localStorage.getItem(LOCAL_STORAGE_AUTO_KEY) !== 'false';

      if (savedCurrency && SUPPORTED_CURRENCIES[savedCurrency] && !isAuto) {
        if (isMounted) {
          setCurrencyState(savedCurrency);
          setCountryState(SUPPORTED_CURRENCIES[savedCurrency].countryCode);
          setIsAutoDetected(false);
          setIsLoading(false);
        }
        return;
      }

      // 3. Auto-detect user's country
      try {
        const detectedCountry = await detectUserCountry();
        const mappedCurrency = getCurrencyForCountry(detectedCountry);

        if (isMounted) {
          setCountryState(detectedCountry);
          setCurrencyState(mappedCurrency);
          setIsAutoDetected(true);
        }
      } catch (err) {
        console.error('Country auto-detection failed:', err);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    initCurrency();

    return () => {
      isMounted = false;
    };
  }, []);

  const setCurrency = useCallback((code: SupportedCurrencyCode) => {
    if (!SUPPORTED_CURRENCIES[code]) return;
    setCurrencyState(code);
    setCountryState(SUPPORTED_CURRENCIES[code].countryCode);
    setIsAutoDetected(false);
    localStorage.setItem(LOCAL_STORAGE_CURRENCY_KEY, code);
    localStorage.setItem(LOCAL_STORAGE_AUTO_KEY, 'false');
  }, []);

  const setCountry = useCallback((countryCode: string) => {
    const mapped = getCurrencyForCountry(countryCode);
    setCurrencyState(mapped);
    setCountryState(countryCode);
    setIsAutoDetected(false);
    localStorage.setItem(LOCAL_STORAGE_CURRENCY_KEY, mapped);
    localStorage.setItem(LOCAL_STORAGE_AUTO_KEY, 'false');
  }, []);

  const convertPrice = useCallback(
    (usdPrice: number): number => {
      return convertUSDAmount(usdPrice, currency, rates);
    },
    [currency, rates]
  );

  const formatPrice = useCallback(
    (usdPrice: number, options?: { showCode?: boolean; roundDecimals?: boolean }): string => {
      return formatCurrencyAmount(usdPrice, currency, rates, options);
    },
    [currency, rates]
  );

  const currencyInfo = useMemo(() => {
    return SUPPORTED_CURRENCIES[currency] || SUPPORTED_CURRENCIES.USD;
  }, [currency]);

  const supportedCurrencies = useMemo(() => {
    return Object.values(SUPPORTED_CURRENCIES);
  }, []);

  const value = useMemo(
    () => ({
      currency,
      country,
      currencyInfo,
      rates,
      isLoading,
      isAutoDetected,
      setCurrency,
      setCountry,
      convertPrice,
      formatPrice,
      supportedCurrencies,
      baseCurrency: BASE_CURRENCY,
    }),
    [
      currency,
      country,
      currencyInfo,
      rates,
      isLoading,
      isAutoDetected,
      setCurrency,
      setCountry,
      convertPrice,
      formatPrice,
      supportedCurrencies,
    ]
  );

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
};

export const useCurrency = (): CurrencyContextType => {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return context;
};
