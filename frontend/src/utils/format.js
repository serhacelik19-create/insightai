export const CURRENCY_CONFIG = {
  USD: { code: 'USD', symbol: '$', locale: 'en-US', label: 'US Dollar ($)' },
  TRY: { code: 'TRY', symbol: '₺', locale: 'tr-TR', label: 'Turkish Lira (₺)' },
  EUR: { code: 'EUR', symbol: '€', locale: 'de-DE', label: 'Euro (€)' },
};

const normalizeCurrency = (currency) => {
  const upper = typeof currency === 'string' ? currency.toUpperCase() : 'USD';
  return CURRENCY_CONFIG[upper] ? upper : 'USD';
};

export const getCurrencySymbol = (currency = 'USD') => {
  return CURRENCY_CONFIG[normalizeCurrency(currency)].symbol;
};

/**
 * Format a numeric value as currency supporting USD, TRY, and EUR.
 */
export const formatCurrency = (value, currency = 'USD', options = {}) => {
  const { decimals = 0, compact = false, signed = false, nullable = false } = options;

  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    if (nullable) return '—';
    value = 0;
  }

  const num = Number(value);
  const code = normalizeCurrency(currency);
  const cfg = CURRENCY_CONFIG[code];

  if (compact && Math.abs(num) >= 1000) {
    return formatCompactNumber(num, code, { signed });
  }

  const absFormatted = new Intl.NumberFormat(cfg.locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Math.abs(num));

  const prefix = num < 0 ? '-' : signed && num > 0 ? '+' : '';
  return `${prefix}${cfg.symbol}${absFormatted}`;
};

/**
 * Format large numbers compactly (e.g., 12.4K, 1.8M) with optional currency symbol.
 */
export const formatCompactNumber = (value, currency = null, options = {}) => {
  const { signed = false } = options;
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return currency ? `${getCurrencySymbol(currency)}0` : '0';
  }

  const num = Number(value);
  const abs = Math.abs(num);
  let formatted;

  if (abs >= 1_000_000_000) {
    formatted = `${(abs / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}B`;
  } else if (abs >= 1_000_000) {
    formatted = `${(abs / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  } else if (abs >= 1_000) {
    formatted = `${(abs / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  } else {
    formatted = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(abs);
  }

  const prefix = num < 0 ? '-' : signed && num > 0 ? '+' : '';
  const sym = currency ? getCurrencySymbol(currency) : '';
  return `${prefix}${sym}${formatted}`;
};

/**
 * Format a plain number with locale grouping.
 */
export const formatNumber = (value, decimals = 0) => {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '0';
  }
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Number(value));
};

/**
 * Format a percentage value (e.g., 24.5 -> "24.5%").
 */
export const formatPercent = (value, decimals = 1, options = {}) => {
  const { signed = false, nullable = false } = options;
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return nullable ? '—' : '0%';
  }
  const num = Number(value);
  const prefix = signed && num > 0 ? '+' : '';
  return `${prefix}${num.toFixed(decimals)}%`;
};

const MONTH_NAMES_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const MONTH_NAMES_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/**
 * Format canonical YYYY-MM period strings for display.
 * style: 'short' -> "Jan 2026", 'long' -> "January 2026", 'iso' -> "2026-01"
 */
export const formatPeriod = (dateStr, style = 'short') => {
  if (!dateStr) return '—';
  const raw = String(dateStr).trim();
  const match = raw.match(/^(\d{4})-(\d{2})$/);
  if (!match) return raw;

  const year = match[1];
  const monthIdx = parseInt(match[2], 10) - 1;
  if (monthIdx < 0 || monthIdx > 11) return raw;

  if (style === 'iso') return raw;
  if (style === 'long') return `${MONTH_NAMES_LONG[monthIdx]} ${year}`;
  return `${MONTH_NAMES_SHORT[monthIdx]} ${year}`;
};
