import { addDays, addMonths as dfAddMonths, getDaysInMonth } from 'date-fns';

/** 'YYYY-MM-DD' for a local Date. */
export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Parse 'YYYY-MM-DD' as a local date (no timezone shift). */
export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

export function todayISO(now: Date = new Date()): string {
  return toISODate(now);
}

export function yesterdayISO(now: Date = new Date()): string {
  return toISODate(addDays(now, -1));
}

/** 'YYYY-MM' of a Date or 'YYYY-MM-DD' string. */
export function monthKey(d: Date | string): string {
  if (typeof d === 'string') return d.slice(0, 7);
  return toISODate(d).slice(0, 7);
}

export function currentMonth(now: Date = new Date()): string {
  return monthKey(now);
}

export function isValidMonth(month: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(month);
}

export function monthToDate(month: string): Date {
  const [y, m] = month.split('-').map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, 1);
}

export function addMonths(month: string, n: number): string {
  return monthKey(dfAddMonths(monthToDate(month), n));
}

export function daysInMonth(month: string): number {
  return getDaysInMonth(monthToDate(month));
}

/** First and last ISO date of a month, inclusive. */
export function monthRange(month: string): { start: string; end: string } {
  return {
    start: `${month}-01`,
    end: `${month}-${String(daysInMonth(month)).padStart(2, '0')}`,
  };
}

/** Months from `from` to `to` inclusive, both 'YYYY-MM'. */
export function monthsBetween(from: string, to: string): string[] {
  const out: string[] = [];
  for (let m = from; m <= to; m = addMonths(m, 1)) out.push(m);
  return out;
}

const monthFmt = new Intl.DateTimeFormat('th-TH', { month: 'long', year: 'numeric' });
const monthShortFmt = new Intl.DateTimeFormat('th-TH', { month: 'short', year: '2-digit' });
const dayFmt = new Intl.DateTimeFormat('th-TH', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const dayShortFmt = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short' });

/** "ธันวาคม 2569" */
export function formatMonthTH(month: string): string {
  return monthFmt.format(monthToDate(month));
}

/** "ธ.ค. 69" */
export function formatMonthShortTH(month: string): string {
  return monthShortFmt.format(monthToDate(month));
}

/** "พ. 9 ธ.ค. 2569" */
export function formatDayTH(iso: string): string {
  return dayFmt.format(parseISODate(iso));
}

/** "9 ธ.ค." */
export function formatDayShortTH(iso: string): string {
  return dayShortFmt.format(parseISODate(iso));
}

/** Clamp a day of month (1-31) to the last day of the given month and return the ISO date. */
export function clampedDate(month: string, dayOfMonth: number): string {
  const day = Math.min(Math.max(1, dayOfMonth), daysInMonth(month));
  return `${month}-${String(day).padStart(2, '0')}`;
}
