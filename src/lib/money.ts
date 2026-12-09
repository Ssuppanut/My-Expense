/** Money helpers. All amounts are stored as integer satang (1 THB = 100 satang). */

export const MAX_SATANG = 999_999_999; // 9,999,999.99 THB

/**
 * Parse a THB string such as "1,234.5" or "฿99" into satang.
 * Returns null when the input is not a valid non negative amount with at most 2 decimals.
 */
export function parseTHB(input: string): number | null {
  const cleaned = input.replace(/[฿,\s]/g, '');
  const match = /^(\d+)(?:\.(\d{0,2}))?$/.exec(cleaned);
  if (!match) return null;
  const baht = Number(match[1]);
  const satang = Number((match[2] ?? '').padEnd(2, '0'));
  const total = baht * 100 + satang;
  return Number.isSafeInteger(total) ? total : null;
}

/** Convert satang to a plain decimal string without grouping, for example 123450 -> "1234.50". */
export function satangToDecimal(satang: number): string {
  const sign = satang < 0 ? '-' : '';
  const abs = Math.abs(Math.round(satang));
  const baht = Math.floor(abs / 100);
  const rest = abs % 100;
  return `${sign}${baht}.${String(rest).padStart(2, '0')}`;
}

function group(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export interface FormatOptions {
  /** Hide ".00" when the amount is a whole number of baht. */
  hideZeroDecimals?: boolean;
  /** Omit the currency symbol. */
  plain?: boolean;
  /** Prefix positive amounts with "+". */
  signed?: boolean;
}

/** Format satang as THB, for example 123450 -> "฿1,234.50". */
export function formatTHB(satang: number, opts: FormatOptions = {}): string {
  const abs = Math.abs(Math.round(satang));
  const baht = Math.floor(abs / 100);
  const rest = abs % 100;
  const decimals = opts.hideZeroDecimals && rest === 0 ? '' : `.${String(rest).padStart(2, '0')}`;
  const sign = satang < 0 ? '-' : opts.signed && satang > 0 ? '+' : '';
  return `${sign}${opts.plain ? '' : '฿'}${group(baht)}${decimals}`;
}

/** Compact format for chart axes, for example 1250000 -> "฿12.5k". */
export function formatTHBCompact(satang: number): string {
  const baht = satang / 100;
  if (Math.abs(baht) >= 1_000_000) return `฿${+(baht / 1_000_000).toFixed(1)}M`;
  if (Math.abs(baht) >= 1_000) return `฿${+(baht / 1_000).toFixed(1)}k`;
  return `฿${Math.round(baht)}`;
}
