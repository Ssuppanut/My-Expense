import { MAX_SATANG, parseTHB, satangToDecimal } from '@/lib/money';

export type KeypadKey = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '.' | 'back';

/**
 * Apply a keypad key to the raw amount string (digits with an optional ".").
 * Returns the unchanged value when the key would make the amount invalid.
 */
export function applyKey(value: string, key: KeypadKey): string {
  if (key === 'back') return value.slice(0, -1);
  if (key === '.') {
    if (value.includes('.')) return value;
    return value === '' ? '0.' : `${value}.`;
  }
  const [, decimals] = value.split('.');
  if (decimals !== undefined && decimals.length >= 2) return value;
  const next = value === '0' ? key : value + key;
  const satang = parseTHB(next);
  if (satang === null || satang > MAX_SATANG) return value;
  return next;
}

/** Amount string to satang, 0 when empty or invalid. */
export function amountToSatang(value: string): number {
  return parseTHB(value) ?? 0;
}

/** Satang to an editable amount string, for example 123450 -> "1234.5", 9900 -> "99". */
export function satangToAmountInput(satang: number): string {
  return satangToDecimal(satang)
    .replace(/\.00$/, '')
    .replace(/(\.\d)0$/, '$1');
}

/** Display the raw input with grouping, keeping a trailing "." or partial decimals. */
export function displayAmount(value: string): string {
  if (value === '') return '0';
  const [int = '0', dec] = value.split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return dec === undefined ? grouped : `${grouped}.${dec}`;
}
