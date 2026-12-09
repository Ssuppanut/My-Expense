import { describe, expect, it } from 'vitest';
import { formatTHB, formatTHBCompact, parseTHB, satangToDecimal } from '@/lib/money';

describe('parseTHB', () => {
  it('parses "1,234.5" to 123450 satang', () => {
    expect(parseTHB('1,234.5')).toBe(123450);
  });
  it('parses whole, two decimals and symbols', () => {
    expect(parseTHB('99')).toBe(9900);
    expect(parseTHB('0.01')).toBe(1);
    expect(parseTHB('฿ 12.34')).toBe(1234);
    expect(parseTHB('5.')).toBe(500);
    expect(parseTHB('9,999,999.99')).toBe(999_999_999);
  });
  it('avoids float errors', () => {
    expect(parseTHB('0.29')).toBe(29);
    expect(parseTHB('1.15')).toBe(115);
  });
  it('rejects invalid input', () => {
    expect(parseTHB('')).toBeNull();
    expect(parseTHB('abc')).toBeNull();
    expect(parseTHB('1.234')).toBeNull();
    expect(parseTHB('-5')).toBeNull();
  });
});

describe('formatTHB', () => {
  it('formats 123450 as "฿1,234.50"', () => {
    expect(formatTHB(123450)).toBe('฿1,234.50');
  });
  it('hides .00 when requested', () => {
    expect(formatTHB(100000, { hideZeroDecimals: true })).toBe('฿1,000');
    expect(formatTHB(100050, { hideZeroDecimals: true })).toBe('฿1,000.50');
  });
  it('handles zero, negative and signed', () => {
    expect(formatTHB(0)).toBe('฿0.00');
    expect(formatTHB(-5050)).toBe('-฿50.50');
    expect(formatTHB(5050, { signed: true })).toBe('+฿50.50');
    expect(formatTHB(5050, { plain: true })).toBe('50.50');
  });
  it('round trips with parseTHB', () => {
    for (const v of [1, 99, 100, 123456789, 999_999_999]) {
      expect(parseTHB(formatTHB(v))).toBe(v);
    }
  });
});

describe('other helpers', () => {
  it('satangToDecimal', () => {
    expect(satangToDecimal(123450)).toBe('1234.50');
    expect(satangToDecimal(5)).toBe('0.05');
  });
  it('formatTHBCompact', () => {
    expect(formatTHBCompact(1_250_000)).toBe('฿12.5k');
    expect(formatTHBCompact(9_900)).toBe('฿99');
  });
});
