import { describe, expect, it } from 'vitest';
import {
  amountToHundredths,
  applyKey,
  displayAmount,
  displayExpression,
  evaluateAmount,
  hasOperator,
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

const calc = (text: string, decimals = 2) => evaluateAmount(text, decimals);

/** Type a string such as "65+35" key by key. */
const press = (text: string, decimals = 2, start = '') =>
  [...text].reduce((v, c) => applyKey(v, c as KeypadKey, decimals), start);

describe('keypad calculator', () => {
  it('builds calculations from keys', () => {
    expect(press('65+35')).toBe('65+35');
    expect(press('12.5*2')).toBe('12.5*2');
    expect(hasOperator('65+35')).toBe(true);
    expect(hasOperator('65')).toBe(false);
    expect(hasOperator('-5')).toBe(false);
  });
  it('adds, subtracts, multiplies and divides', () => {
    expect(calc('65+35')).toBe(10000);
    expect(calc('100-30')).toBe(7000);
    expect(calc('12.5*4')).toBe(5000);
    expect(calc('100/8')).toBe(1250);
  });
  it('multiplies and divides before adding and subtracting', () => {
    expect(calc('10+5*2')).toBe(2000);
    expect(calc('100-20/4')).toBe(9500);
    expect(calc('2*3+4*5')).toBe(2600);
  });
  it('is exact for decimal sums', () => {
    expect(calc('0.1+0.2')).toBe(30);
    expect(calc('19.99*3')).toBe(5997);
  });
  it('rounds to 2 decimals, or whole units for currencies without minor units', () => {
    expect(calc('10/3')).toBe(333);
    expect(calc('20/3')).toBe(667);
    expect(calc('10/3', 0)).toBe(300);
    expect(calc('1000/8', 0)).toBe(12500);
  });
  it('rejects division by zero', () => {
    expect(calc('5/0')).toBeNull();
    expect(calc('5/0.0')).toBeNull();
    expect(calc('1+5/0')).toBeNull();
  });
  it('rejects zero, negative and oversized results', () => {
    expect(calc('5-5')).toBeNull();
    expect(calc('5-8')).toBeNull();
    expect(calc('-5')).toBeNull();
    expect(calc('0')).toBeNull();
    expect(calc('999999999+1')).toBeNull();
    expect(calc('999999999*999999999')).toBeNull();
    expect(calc('0.001')).toBeNull();
  });
  it('allows a leading minus when the result is positive', () => {
    expect(calc('-5+10')).toBe(500);
    expect(press('-5+10')).toBe('-5+10');
  });
  it('ignores a trailing operator or decimal point', () => {
    expect(calc('65+')).toBe(6500);
    expect(calc('65+35*')).toBe(10000);
    expect(calc('65.')).toBe(6500);
    expect(calc('')).toBeNull();
    expect(calc('-')).toBeNull();
  });
  it('replaces a repeated operator instead of stacking it', () => {
    expect(press('5++')).toBe('5+');
    expect(press('5+-')).toBe('5-');
    expect(press('5*/')).toBe('5/');
    expect(press('5-*')).toBe('5*');
  });
  it('ignores an operator with nothing before it, except a leading minus', () => {
    expect(press('+')).toBe('');
    expect(press('*')).toBe('');
    expect(press('/')).toBe('');
    expect(press('-')).toBe('-');
    expect(press('--')).toBe('-');
    expect(press('-+')).toBe('-');
  });
  it('drops a dangling decimal point before an operator', () => {
    expect(press('5.+')).toBe('5+');
  });
  it('applies decimal and digit limits to each number separately', () => {
    expect(press('1.5+2.25')).toBe('1.5+2.25');
    expect(press('1.5.+2.2.5')).toBe('1.5+2.25');
    expect(press('1.234+1.234')).toBe('1.23+1.23');
    expect(press('1.5+.5')).toBe('1.5+0.5');
    expect(press('5+007')).toBe('5+7');
    expect(press('1+5', 0, '')).toBe('1+5');
    expect(press('1.5+2.5', 0)).toBe('15+25');
  });
  it('enforces the maximum per number', () => {
    expect(press('1+9999999999')).toBe('1+999999999');
  });
  it('stops growing at the length limit', () => {
    const long = press('1+'.repeat(40));
    expect(long.length).toBeLessThanOrEqual(40);
    expect(press('1', 2, long)).toBe(long);
  });
  it('backspace removes operators too', () => {
    expect(press('65+35')).toBe('65+35');
    expect(applyKey('65+', 'back')).toBe('65');
    expect(applyKey('65+3', 'back')).toBe('65+');
  });
  it('shows calculations with locale separators and glyphs', () => {
    expect(displayExpression('65+35', 'en-US')).toBe('65 + 35');
    expect(displayExpression('1234.5*2', 'de-DE')).toBe('1.234,5 \u00d7 2');
    expect(displayExpression('100-30/', 'en-US')).toBe('100 \u2212 30 \u00f7 ');
    expect(displayExpression('-5+10', 'en-US')).toBe('\u22125 + 10');
    expect(displayExpression('', 'en-US')).toBe('0');
  });
});
