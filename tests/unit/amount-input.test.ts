import { describe, expect, it } from 'vitest';
import {
  amountToHundredths,
  applyKey,
  displayAmount,
  hundredthsToAmountInput,
  parseDisplayedAmount,
  type KeypadKey,
} from '@/components/quick-add/amount-input';

const type = (keys: KeypadKey[], decimals = 2, start = '') =>
  keys.reduce((v, k) => applyKey(v, k, decimals), start);

describe('keypad amount input', () => {
  it('builds amounts with up to 2 decimals', () => {
    expect(type(['1', '2', '.', '5', '0', '9'])).toBe('12.50');
    expect(amountToHundredths('12.50')).toBe(1250);
  });
  it('handles leading zero and decimal point', () => {
    expect(type(['0', '0', '5'])).toBe('5');
    expect(type(['.', '5'])).toBe('0.5');
    expect(type(['1', '.', '.'])).toBe('1.');
  });
  it('ignores the decimal key for currencies without minor units', () => {
    expect(type(['1', '.', '5'], 0)).toBe('15');
  });
  it('enforces the maximum of 999,999,999', () => {
    const nines = Array<KeypadKey>(9).fill('9');
    expect(type([...nines, '.', '9', '9'])).toBe('999999999.');
    expect(type([...nines, '9'])).toBe('999999999');
    expect(amountToHundredths(type(nines))).toBe(99_999_999_900);
  });
  it('backspace', () => {
    expect(type(['1', '2', 'back'])).toBe('1');
    expect(type(['back'])).toBe('');
  });
  it('displays with the locale separators', () => {
    expect(displayAmount('1234567.5', 'en-US')).toBe('1,234,567.5');
    expect(displayAmount('1234567.5', 'de-DE')).toBe('1.234.567,5');
    expect(displayAmount('12.', 'fr-FR')).toBe('12,');
    expect(displayAmount('', 'en-US')).toBe('0');
  });
  it('parse and format round trip in every keypad locale', () => {
    for (const locale of ['en-US', 'de-DE', 'fr-FR', 'pt-BR', 'th-TH', 'ja-JP', 'id-ID']) {
      for (const raw of ['0.5', '12.05', '1234567.89', '999999999', '7.']) {
        expect(parseDisplayedAmount(displayAmount(raw, locale), locale), locale).toBe(raw);
      }
    }
  });
  it('converts stored hundredths to an editable value', () => {
    expect(hundredthsToAmountInput(123450)).toBe('1234.5');
    expect(hundredthsToAmountInput(9900)).toBe('99');
    expect(hundredthsToAmountInput(1)).toBe('0.01');
  });
});
