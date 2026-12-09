import { describe, expect, it } from 'vitest';
import {
  amountToSatang,
  applyKey,
  displayAmount,
  satangToAmountInput,
  type KeypadKey,
} from '@/components/quick-add/amount-input';

const type = (keys: KeypadKey[], start = '') => keys.reduce(applyKey, start);

describe('keypad amount input', () => {
  it('builds amounts with up to 2 decimals', () => {
    expect(type(['1', '2', '.', '5', '0', '9'])).toBe('12.50');
    expect(amountToSatang('12.50')).toBe(1250);
  });
  it('handles leading zero and decimal point', () => {
    expect(type(['0', '0', '5'])).toBe('5');
    expect(type(['.', '5'])).toBe('0.5');
    expect(type(['1', '.', '.'])).toBe('1.');
  });
  it('enforces the maximum of 9,999,999.99', () => {
    const max = type(['9', '9', '9', '9', '9', '9', '9', '.', '9', '9']);
    expect(max).toBe('9999999.99');
    expect(type(['9', '9', '9', '9', '9', '9', '9', '9'])).toBe('9999999');
  });
  it('backspace', () => {
    expect(type(['1', '2', 'back'])).toBe('1');
    expect(type(['back'])).toBe('');
  });
  it('display and conversions', () => {
    expect(displayAmount('1234567.5')).toBe('1,234,567.5');
    expect(displayAmount('')).toBe('0');
    expect(satangToAmountInput(123450)).toBe('1234.5');
    expect(satangToAmountInput(9900)).toBe('99');
    expect(satangToAmountInput(1)).toBe('0.01');
  });
});
