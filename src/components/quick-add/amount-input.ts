import { MAX_AMOUNT, amountToDecimal, decimalSeparator, parseAmount } from '@/lib/money';
import { getLocaleState } from '@/lib/settings';

export type Operator = '+' | '-' | '*' | '/';
export type KeypadKey =
  '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '.' | 'back' | Operator;

const OPERATORS = '+-*/';
const MAX_LENGTH = 40;

export const isOperator = (c: string | undefined): c is Operator =>
  c !== undefined && c.length === 1 && OPERATORS.includes(c);

/** Display glyph for an operator key. */
export const OPERATOR_SYMBOL: Record<Operator, string> = {
  '+': '+',
  '-': '\u2212',
  '*': '\u00d7',
  '/': '\u00f7',
};

/** True when the value is a calculation such as "65+35", not a plain number. */
export function hasOperator(value: string): boolean {
  // A leading "-" is a sign, not an operator.
  return [...value.slice(1)].some(isOperator);
}

/**
 * Apply a keypad key to the raw input. The raw value is dot-decimal digits, optionally
 * combined with the operators + - * / (for example "65+35.5*2"), whatever separator the
 * keypad shows. The number being typed follows the same rules as a plain amount.
 * `decimals` is 0 for currencies without minor units, which ignores the "." key.
 * Returns the unchanged value when the key would make the input invalid.
 */
export function applyKey(value: string, key: KeypadKey, decimals = 2): string {
  if (key === 'back') return value.slice(0, -1);
  if (isOperator(key)) {
    if (value === '') return key === '-' ? '-' : value;
    const last = value.at(-1);
    // A lone leading "-" (a sign) cannot be replaced or followed by another operator.
    if (value === '-') return value;
    if (isOperator(last)) return `${value.slice(0, -1)}${key}`;
    if (value.length >= MAX_LENGTH) return value;
    return `${last === '.' ? value.slice(0, -1) : value}${key}`;
  }
  // The number currently being typed: everything after the last operator.
  let cut = value.length;
  while (cut > 0 && !isOperator(value[cut - 1])) cut--;
  const head = value.slice(0, cut);
  const current = value.slice(cut);
  if (key === '.') {
    if (decimals === 0 || current.includes('.')) return value;
    if (value.length >= MAX_LENGTH) return value;
    return `${head}${current === '' ? '0.' : `${current}.`}`;
  }
  const [, fraction] = current.split('.');
  if (fraction !== undefined && fraction.length >= decimals) return value;
  if (value.length >= MAX_LENGTH) return value;
  const next = current === '0' ? key : current + key;
  const amount = parseAmount(next);
  if (amount === null || amount > MAX_AMOUNT) return value;
  return head + next;
}

/**
 * Evaluate the raw input to hundredths of the display currency, with the usual precedence
 * (* and / before + and -). A trailing operator is ignored. Returns null when the input
 * is not a valid amount: empty, division by zero, or a result outside 0.01 to 999,999,999.
 * Currencies without minor units round to whole units.
 */
export function evaluateAmount(value: string, decimals = 2): number | null {
  let expr = value;
  while (isOperator(expr.at(-1))) expr = expr.slice(0, -1);
  if (expr.endsWith('.')) expr = expr.slice(0, -1);
  if (expr === '' || expr === '-') return null;
  const tokens = expr.match(/(?<![\d.])-?\d+(?:\.\d*)?|[+\-*/]/g);
  if (!tokens || tokens.join('') !== expr) return null;

  // First pass: * and /. Second pass: + and -.
  const terms: number[] = [];
  const signs: ('+' | '-')[] = [];
  let acc = Number(tokens[0]);
  for (let i = 1; i < tokens.length; i += 2) {
    const op = tokens[i] as Operator;
    const n = Number(tokens[i + 1]);
    if (op === '*') acc *= n;
    else if (op === '/') {
      if (n === 0) return null;
      acc /= n;
    } else {
      terms.push(acc);
      signs.push(op);
      acc = n;
    }
  }
  terms.push(acc);
  let result = terms[0]!;
  signs.forEach((sg, i) => {
    result += sg === '+' ? terms[i + 1]! : -terms[i + 1]!;
  });

  const hundredths = decimals === 0 ? Math.round(result) * 100 : Math.round(result * 100);
  if (!Number.isFinite(hundredths) || hundredths <= 0 || hundredths > MAX_AMOUNT) return null;
  return hundredths;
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

/** Show raw input (a number or a calculation) with locale separators and operator glyphs. */
export function displayExpression(
  value: string,
  locale: string = getLocaleState().intlLocale,
): string {
  const tokens = value.match(/\d[\d.]*|[+\-*/]/g) ?? [];
  if (tokens.length === 0) return displayAmount('', locale);
  return tokens
    .map((tok, i) => {
      if (!isOperator(tok)) return displayAmount(tok, locale);
      // A leading "-" is a sign and sits right against the number.
      return i === 0 ? OPERATOR_SYMBOL[tok] : ` ${OPERATOR_SYMBOL[tok]} `;
    })
    .join('');
}
