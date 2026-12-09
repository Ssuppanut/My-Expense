/**
 * Money helpers. Every amount is stored as an integer number of hundredths of the display
 * currency (value x 100), whatever the currency, so switching the currency never changes
 * stored numbers. Formatting uses Intl with the active locale and currency.
 */
import { currencyDecimals, type CurrencyCode } from './locale';
import { getLocaleState } from './settings';

/** 999,999,999 display units. */
export const MAX_AMOUNT = 99_999_999_900;

/**
 * Parse a dot-decimal string such as "1,234.5" into hundredths. Grouping commas, spaces and
 * currency symbols are ignored. Returns null for anything that is not a non-negative amount
 * with at most 2 decimals. Used for CSV and the keypad's internal value, which are always
 * dot-decimal whatever the language.
 */
export function parseAmount(input: string): number | null {
  const cleaned = input.replace(/[,\s]/g, '').replace(/^[^\d.-]+/, '');
  const match = /^(\d+)(?:\.(\d{0,2}))?$/.exec(cleaned);
  if (!match) return null;
  const units = Number(match[1]);
  const cents = Number((match[2] ?? '').padEnd(2, '0'));
  const total = units * 100 + cents;
  return Number.isSafeInteger(total) ? total : null;
}

/** Hundredths to a plain dot-decimal string without grouping, for example 123450 -> "1234.50". */
export function amountToDecimal(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(Math.round(amount));
  const units = Math.floor(abs / 100);
  const rest = abs % 100;
  return `${sign}${units}.${String(rest).padStart(2, '0')}`;
}

export interface FormatOptions {
  /** Hide the decimals when the amount is a whole number of units. */
  hideZeroDecimals?: boolean;
  /** Prefix positive amounts with "+". */
  signed?: boolean;
  /** Defaults to the active currency. */
  currency?: CurrencyCode;
  /** Defaults to the active Intl locale. */
  locale?: string;
}

const cache = new Map<string, Intl.NumberFormat>();
function nf(locale: string, opts: Intl.NumberFormatOptions): Intl.NumberFormat {
  const key = `${locale}|${JSON.stringify(opts)}`;
  let f = cache.get(key);
  if (!f) {
    f = new Intl.NumberFormat(locale, opts);
    cache.set(key, f);
  }
  return f;
}

function resolve(opts: FormatOptions): { locale: string; currency: CurrencyCode } {
  const state = getLocaleState();
  return { locale: opts.locale ?? state.intlLocale, currency: opts.currency ?? state.currency };
}

/**
 * Format hundredths in the active currency, for example 123450 -> "฿1,234.50" or "1.234,50 €".
 * Currencies without minor units (JPY, KRW, VND, IDR) are rounded to whole units for display.
 */
export function formatMoney(amount: number, opts: FormatOptions = {}): string {
  const { locale, currency } = resolve(opts);
  const whole = Math.round(amount) % 100 === 0;
  const digits = currencyDecimals(currency) === 0 || (opts.hideZeroDecimals && whole) ? 0 : 2;
  return nf(locale, {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    signDisplay: opts.signed ? 'exceptZero' : 'auto',
  }).format(amount / 100);
}

/** Compact format for chart axes and tight spaces, for example 1250000 -> "฿13K". */
export function formatMoneyCompact(amount: number, opts: FormatOptions = {}): string {
  const { locale, currency } = resolve(opts);
  return nf(locale, {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
    notation: 'compact',
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
  }).format(amount / 100);
}

/** The locale's decimal separator, "." or "," for example. */
export function decimalSeparator(locale: string = getLocaleState().intlLocale): string {
  return (
    nf(locale, { minimumFractionDigits: 1 })
      .formatToParts(1.5)
      .find((p) => p.type === 'decimal')?.value ?? '.'
  );
}

/** The currency symbol and whether the locale writes it before the number. */
export function currencyAffix(opts: FormatOptions = {}): { symbol: string; before: boolean } {
  const { locale, currency } = resolve(opts);
  const parts = nf(locale, {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
  }).formatToParts(1);
  const ci = parts.findIndex((p) => p.type === 'currency');
  const ii = parts.findIndex((p) => p.type === 'integer');
  return { symbol: parts[ci]?.value ?? currency, before: ci < ii };
}

/**
 * Parse an amount typed in a text field in the active locale ("1.234,5" in German,
 * "1,234.5" in English). A lone "." or "," followed by 1 or 2 digits at the end is always
 * taken as the decimal separator, so both "12.5" and "12,5" work everywhere.
 */
export function parseLocalAmount(
  input: string,
  locale: string = getLocaleState().intlLocale,
): number | null {
  const s = input.replace(/[\s\u00a0\u202f']/g, '').replace(/^[^\d.,-]+|[^\d.,]+$/g, '');
  const m = /^(.*?)([.,])(\d{1,2})$/.exec(s);
  const sep = decimalSeparator(locale);
  if (m && !(m[2] !== sep && m[3]!.length === 3)) {
    return parseAmount(`${m[1]!.replace(/[.,]/g, '')}.${m[3]}`);
  }
  return parseAmount(s.replace(/[.,]/g, ''));
}

/** Plain number in the active locale, for counts. */
export function formatNumber(n: number, locale: string = getLocaleState().intlLocale): string {
  return nf(locale, {}).format(n);
}
