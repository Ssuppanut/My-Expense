import { describe, expect, it } from 'vitest';
import {
  addMonths,
  clampedDate,
  daysInMonth,
  formatMonth,
  monthKey,
  monthRange,
  monthsBetween,
  parseISODate,
  toISODate,
} from '@/lib/dates';

describe('dates', () => {
  it('month arithmetic crosses years', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2026-01', -1)).toBe('2025-12');
  });
  it('days in month and range', () => {
    expect(daysInMonth('2024-02')).toBe(29);
    expect(daysInMonth('2025-02')).toBe(28);
    expect(monthRange('2026-04')).toEqual({ start: '2026-04-01', end: '2026-04-30' });
  });
  it('clamps day of month', () => {
    expect(clampedDate('2025-02', 31)).toBe('2025-02-28');
    expect(clampedDate('2024-02', 31)).toBe('2024-02-29');
    expect(clampedDate('2026-01', 31)).toBe('2026-01-31');
  });
  it('local ISO parsing round trips', () => {
    expect(toISODate(parseISODate('2026-03-09'))).toBe('2026-03-09');
    expect(monthKey('2026-03-09')).toBe('2026-03');
  });
  it('months between', () => {
    expect(monthsBetween('2025-11', '2026-02')).toEqual([
      '2025-11',
      '2025-12',
      '2026-01',
      '2026-02',
    ]);
    expect(monthsBetween('2026-03', '2026-02')).toEqual([]);
  });
  it('formats Thai month with Buddhist Era year', () => {
    expect(formatMonth('2026-12', 'th-TH')).toContain('2569');
    expect(formatMonth('2026-12', 'en-US')).toBe('December 2026');
  });
});
