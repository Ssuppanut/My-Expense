import { describe, expect, it } from 'vitest';
import {
  amountToDecimal,
  currencyAffix,
  decimalSeparator,
  formatMoney,
  formatMoneyCompact,
  MAX_AMOUNT,
  parseAmount,
  parseLocalAmount,
} from '@/lib/money';
import { CURRENCIES, ZERO_DECIMAL_CURRENCIES } from '@/lib/locale';

describe('parseAmount', () => {
  it('parses "1,234.5" to 123450 hundredths', () => {
    expect(parseAmount('1,234.5')).toBe(123450);
  });
  it('parses whole, two decimals and symbols', () => {
    expect(parseAmount('99')).toBe(9900);
    expect(parseAmount('0.01')).toBe(1);
    expect(parseAmount('฿ 12.34')).toBe(1234);
    expect(parseAmount('$5.')).toBe(500);
    expect(parseAmount('999,999,999')).toBe(MAX_AMOUNT);
  });
  it('avoids float errors', () => {
    expect(parseAmount('0.29')).toBe(29);
    expect(parseAmount('1.15')).toBe(115);
  });
  it('rejects invalid input', () => {
    expect(parseAmount('')).toBeNull();
    expect(parseAmount('abc')).toBeNull();
    expect(parseAmount('1.234')).toBeNull();
    expect(parseAmount('-5')).toBeNull();
  });
});

describe('formatMoney', () => {
  it('formats with the given locale and currency', () => {
    expect(formatMoney(123450, { locale: 'th-TH', currency: 'THB' })).toBe('฿1,234.50');
    expect(formatMoney(123450, { locale: 'en-US', currency: 'USD' })).toBe('$1,234.50');
    expect(formatMoney(123450, { locale: 'de-DE', currency: 'EUR' })).toBe('1.234,50\u00a0€');
  });
  it('hides zero decimals when requested', () => {
    const o = { locale: 'en-US', currency: 'USD' } as const;
    expect(formatMoney(100000, { ...o, hideZeroDecimals: true })).toBe('$1,000');
    expect(formatMoney(100050, { ...o, hideZeroDecimals: true })).toBe('$1,000.50');
  });
  it('handles zero, negative and signed', () => {
    const o = { locale: 'en-US', currency: 'USD' } as const;
    expect(formatMoney(0, o)).toBe('$0.00');
    expect(formatMoney(-5050, o)).toBe('-$50.50');
    expect(formatMoney(5050, { ...o, signed: true })).toBe('+$50.50');
  });

  for (const locale of ['en-US', 'de-DE', 'ja-JP', 'th-TH']) {
    it(`formats all 20 currencies in ${locale} without throwing`, () => {
      for (const currency of CURRENCIES) {
        const text = formatMoney(123456, { locale, currency });
        expect(text.length).toBeGreaterThan(0);
        expect(formatMoneyCompact(MAX_AMOUNT, { locale, currency }).length).toBeGreaterThan(0);
        expect(() => currencyAffix({ locale, currency })).not.toThrow();
      }
    });
  }

  it('shows no decimals for JPY, KRW, VND and IDR', () => {
    expect([...ZERO_DECIMAL_CURRENCIES].sort()).toEqual(['IDR', 'JPY', 'KRW', 'VND']);
    for (const currency of ZERO_DECIMAL_CURRENCIES) {
      for (const locale of ['en-US', 'de-DE', 'ja-JP', 'th-TH']) {
        const text = formatMoney(123456, { locale, currency });
        expect(text, `${currency} ${locale}`).toMatch(/1[,.\s\u00a0\u202f]?235/);
        expect(text).not.toMatch(/[.,]\d{2}(?!\d)/);
      }
    }
  });

  it('round trips with parseAmount for dot-decimal locales', () => {
    for (const v of [1, 99, 100, 123456789, MAX_AMOUNT]) {
      expect(parseAmount(formatMoney(v, { locale: 'en-US', currency: 'USD' }))).toBe(v);
    }
  });
});

describe('other helpers', () => {
  it('amountToDecimal', () => {
    expect(amountToDecimal(123450)).toBe('1234.50');
    expect(amountToDecimal(5)).toBe('0.05');
  });
  it('formatMoneyCompact', () => {
    expect(formatMoneyCompact(1_250_000, { locale: 'en-US', currency: 'USD' })).toBe('$12.5K');
    expect(formatMoneyCompact(9_900, { locale: 'en-US', currency: 'USD' })).toBe('$99');
  });
  it('decimalSeparator and currencyAffix', () => {
    expect(decimalSeparator('en-US')).toBe('.');
    expect(decimalSeparator('de-DE')).toBe(',');
    expect(currencyAffix({ locale: 'en-US', currency: 'USD' })).toEqual({
      symbol: '$',
      before: true,
    });
    expect(currencyAffix({ locale: 'de-DE', currency: 'EUR' })).toEqual({
      symbol: '€',
      before: false,
    });
  });
});

describe('parseLocalAmount', () => {
  it('reads typed amounts in the active locale', () => {
    expect(parseLocalAmount('1.234,5', 'de-DE')).toBe(123450);
    expect(parseLocalAmount('1,234.5', 'en-US')).toBe(123450);
    expect(parseLocalAmount('12,50', 'en-US')).toBe(1250);
    expect(parseLocalAmount('12.5', 'de-DE')).toBe(1250);
    expect(parseLocalAmount('1 234,56 €', 'fr-FR')).toBe(123456);
    expect(parseLocalAmount('1.234', 'de-DE')).toBe(123400);
    expect(parseLocalAmount('1,234', 'en-US')).toBe(123400);
    expect(parseLocalAmount('abc', 'en-US')).toBeNull();
  });
});
