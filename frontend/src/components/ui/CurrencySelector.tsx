import React, { useState, useRef, useEffect } from 'react';
import { useCurrency } from '../../hooks/useCurrency';
import type { SupportedCurrencyCode } from '../../types/currency';

interface CurrencySelectorProps {
  variant?: 'header' | 'mobile' | 'footer';
  className?: string;
}

export const CurrencySelector: React.FC<CurrencySelectorProps> = ({
  variant = 'header',
  className = '',
}) => {
  const {
    currency,
    currencyInfo,
    supportedCurrencies,
    setCurrency,
    isAutoDetected,
    isLoading,
  } = useCurrency();

  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const filteredCurrencies = supportedCurrencies.filter((c) =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.countryName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSelect = (code: SupportedCurrencyCode) => {
    setCurrency(code);
    setIsOpen(false);
    setSearchTerm('');
  };

  if (variant === 'mobile') {
    return (
      <div className={`pt-3 border-t border-border-light/60 ${className}`}>
        <p className="text-[10px] uppercase font-bold tracking-widest text-neutral-400 mb-2">
          Country & Currency {isAutoDetected && <span className="text-accent lowercase font-normal">(auto-detected)</span>}
        </p>
        <div className="relative">
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value as SupportedCurrencyCode)}
            className="w-full bg-background border border-border-light rounded-md py-2.5 px-3 text-sm text-primary font-body appearance-none cursor-pointer focus:outline-none focus:border-accent"
          >
            {supportedCurrencies.map((c) => (
              <option key={c.code} value={c.code}>
                {c.flag} {c.countryName} — {c.code} ({c.symbol.trim()})
              </option>
            ))}
          </select>
          <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-xs text-neutral-400">
            ▼
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative inline-block text-left ${className}`} ref={dropdownRef}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="group flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-primary hover:text-accent border border-border-light hover:border-accent/40 rounded-full bg-background/50 hover:bg-background transition-all duration-200 cursor-pointer shadow-2xs"
        aria-haspopup="true"
        aria-expanded={isOpen}
        title={`Shipping to ${currencyInfo.countryName}. Click to change currency.`}
      >
        <span className="text-sm leading-none">{currencyInfo.flag}</span>
        {/* <span className="font-semibold tracking-wider text-[11px]">{currencyInfo.code}</span> */}
        <span className="text-neutral-400 text-[10px] group-hover:text-accent font-light">({currencyInfo.symbol.trim()})</span>
        <svg
          className={`w-3 h-3 text-neutral-400 group-hover:text-accent transition-transform duration-200 ${isOpen ? 'rotate-180 text-accent' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div
          className="absolute right-0 mt-2 w-72 max-w-[90vw] origin-top-right rounded-xl bg-background border border-border-light shadow-2xl z-50 overflow-hidden animate-fadeIn"
          style={{ animationDuration: '150ms' }}
        >
          {/* Header */}
          <div className="p-3 bg-background-alt border-b border-border-light">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                Select Currency
              </span>
              {isAutoDetected && (
                <span className="text-[9px] bg-accent/15 text-accent px-1.5 py-0.5 rounded font-medium">
                  Auto-detected
                </span>
              )}
            </div>

            {/* Quick Search */}
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search country or currency..."
              className="w-full text-xs px-2.5 py-1.5 bg-background border border-border-light rounded-md text-primary placeholder:text-neutral-400 focus:outline-none focus:border-accent"
              autoFocus
            />
          </div>

          {/* List of Currencies */}
          <div className="max-h-64 overflow-y-auto py-1 divide-y divide-border-light/40">
            {isLoading ? (
              <div className="p-4 text-center text-xs text-neutral-400">Loading currencies...</div>
            ) : filteredCurrencies.length === 0 ? (
              <div className="p-4 text-center text-xs text-neutral-400">No match found</div>
            ) : (
              filteredCurrencies.map((c) => {
                const isSelected = c.code === currency;
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => handleSelect(c.code as SupportedCurrencyCode)}
                    className={`w-full flex items-center justify-between px-3.5 py-2 text-left text-xs transition-colors cursor-pointer ${isSelected
                        ? 'bg-accent/10 text-accent font-semibold'
                        : 'text-primary hover:bg-neutral-50 hover:text-accent'
                      }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-base shrink-0">{c.flag}</span>
                      <div className="truncate">
                        <span className="font-medium truncate block">{c.countryName}</span>
                        <span className="text-[10px] text-neutral-400 block">{c.name}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 pl-2">
                      <span className="font-mono text-xs">{c.code}</span>
                      <span className="text-neutral-400 text-[11px]">({c.symbol.trim()})</span>
                      {isSelected && (
                        <svg className="w-3.5 h-3.5 text-accent ml-1" fill="currentColor" viewBox="0 0 20 20">
                          <path
                            fillRule="evenodd"
                            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                            clipRule="evenodd"
                          />
                        </svg>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
