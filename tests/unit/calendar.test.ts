import { describe, expect, it } from 'vitest';
import {
  clampDate,
  firstDayForRegion,
  firstDayOfWeek,
  isDayDisabled,
  monthGrid,
  moveByKey,
  shiftMonths,
  weekdayLabels,
} from '@/lib/calendar';

describe('calendar', () => {
  it('follows the locale for the first day of the week', () => {
    expect(firstDayOfWeek('en-US')).toBe(0);
    expect(firstDayOfWeek('th-TH')).toBe(0);
    expect(firstDayOfWeek('ja')).toBe(0);
    expect(firstDayOfWeek('de-DE')).toBe(1);
    expect(firstDayOfWeek('fr')).toBe(1);
    expect(firstDayOfWeek('en-GB')).toBe(1);
    expect(firstDayOfWeek('not a locale')).toBe(1);
  });

  it('has a region fallback for browsers without week info', () => {
    expect(firstDayForRegion('US')).toBe(0);
    expect(firstDayForRegion('TH')).toBe(0);
    expect(firstDayForRegion('DE')).toBe(1);
    expect(firstDayForRegion('EG')).toBe(6);
    expect(firstDayForRegion(undefined)).toBe(1);
  });

  it('builds whole weeks around the month for each week start', () => {
    // December 2026 starts on a Tuesday and has 31 days.
    const sun = monthGrid('2026-12', 0);
    expect(sun[0]).toEqual([
      '2026-11-29',
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
    ]);
    expect(sun.at(-1)!.at(-1)).toBe('2027-01-02');
    const mon = monthGrid('2026-12', 1);
    expect(mon[0]![0]).toBe('2026-11-30');
    expect(mon.at(-1)!.at(-1)).toBe('2027-01-03');
    // February 2026 starts on a Sunday: exactly four weeks with a Sunday start.
    expect(monthGrid('2026-02', 0)).toHaveLength(4);
    expect(monthGrid('2026-02', 1)).toHaveLength(5);
    expect(monthGrid('2028-02', 1).flat()).toContain('2028-02-29');
  });

  it('labels weekdays in the locale starting at the week start', () => {
    const en = weekdayLabels('en-US', 0).map((d) => d.short);
    expect(en[0]).toBe('Sun');
    expect(weekdayLabels('de-DE', 1)[0]!.long).toBe('Montag');
    expect(weekdayLabels('ja', 0)).toHaveLength(7);
  });

  it('disables days outside min and max', () => {
    expect(isDayDisabled('2026-12-10', undefined, '2026-12-09')).toBe(true);
    expect(isDayDisabled('2026-12-09', undefined, '2026-12-09')).toBe(false);
    expect(isDayDisabled('2026-11-30', '2026-12-01')).toBe(true);
    expect(isDayDisabled('2026-12-01', '2026-12-01')).toBe(false);
    expect(clampDate('2027-01-01', undefined, '2026-12-09')).toBe('2026-12-09');
    expect(clampDate('2026-01-01', '2026-02-01')).toBe('2026-02-01');
  });

  it('moves by day, week and month across month boundaries', () => {
    expect(moveByKey('2026-12-31', 'ArrowRight', 1)).toBe('2027-01-01');
    expect(moveByKey('2026-12-01', 'ArrowLeft', 1)).toBe('2026-11-30');
    expect(moveByKey('2026-12-03', 'ArrowUp', 1)).toBe('2026-11-26');
    expect(moveByKey('2026-12-29', 'ArrowDown', 1)).toBe('2027-01-05');
    expect(moveByKey('2026-03-31', 'PageUp', 1)).toBe('2026-02-28');
    expect(moveByKey('2026-01-31', 'PageDown', 1)).toBe('2026-02-28');
    // 2026-12-09 is a Wednesday.
    expect(moveByKey('2026-12-09', 'Home', 1)).toBe('2026-12-07');
    expect(moveByKey('2026-12-09', 'Home', 0)).toBe('2026-12-06');
    expect(moveByKey('2026-12-09', 'End', 0)).toBe('2026-12-12');
    expect(moveByKey('2026-12-09', 'Enter', 0)).toBeNull();
    expect(shiftMonths('2024-02-29', 12)).toBe('2025-02-28');
  });
});
