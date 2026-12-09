import { MAX_AMOUNT, amountToDecimal, decimalSeparator, parseAmount } from '@/lib/money';
import { getLocaleState } from '@/lib/settings';

export type KeypadKey = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '.' | 'back';

/**
 * Apply a keypad key to the raw amount string. The raw value is always dot-decimal
 * (digits with an optional "."), whatever separator the keypad shows.
 * `decimals` is 0 for currencies without minor units, which ignores the "." key.
 * Returns the unchanged value when the key would make the amount invalid.
 */
export function applyKey(value: string, key: KeypadKey, decimals = 2): string {
  if (key === 'back') return value.slice(0, -1);
  if (key === '.') {
    if (decimals === 0 || value.includes('.')) return value;
    return value === '' ? '0.' : `${value}.`;
  }
  const [, fraction] = value.split('.');
  if (fraction !== undefined && fraction.length >= decimals) return value;
  const next = value === '0' ? key : value + key;
  const amount = parseAmount(next);
  if (amount === null || amount > MAX_AMOUNT) return value;
  return next;
}

/** Amount string to hundredths, 0 when empty or invalid. */
export function amountToHundredths(value: string): number {
  return parseAmount(value) ?? 0;
}

/** Hundredths to an editable amount string, for example 123450 -> "1234.5", 9900 -> "99". */
export function hundredthsToAmountInput(amount: number): string {
  return amountToDecimal(amount)
    .replace(/\.00$/, '')
    .replace(/(\.\d)0$/, '$1');
}

/**
 * Show the raw input with the locale's grouping and decimal separator, keeping a trailing
 * separator or partial decimals while typing. "1234.5" -> "1,234.5" (en) or "1.234,5" (de).
 */
export function displayAmount(value: string, locale: string = getLocaleState().intlLocale): string {
  const [int = '0', dec] = (value === '' ? '0' : value).split('.');
  const grouped = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(Number(int));
  return dec === undefined ? grouped : `${grouped}${decimalSeparator(locale)}${dec}`;
}

/** Parse a displayed value back into the raw dot-decimal input (for tests and paste). */
export function parseDisplayedAmount(text: string, locale: string): string {
  const sep = decimalSeparator(locale);
  const digits = text.replace(new RegExp(`[^\\d${sep === '.' ? '\\.' : sep}]`, 'g'), '');
  return sep === '.' ? digits : digits.replace(sep, '.');
}
