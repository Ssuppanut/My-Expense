import {
  addDays,
  addMonths as dfAddMonths,
  differenceInCalendarDays,
  getDaysInMonth,
} from 'date-fns';
import { getLocaleState } from './settings';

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

const fmtCache = new Map<string, Intl.DateTimeFormat>();

function dtf(locale: string, opts: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = locale + JSON.stringify(opts);
  let f = fmtCache.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat(locale, opts);
    fmtCache.set(key, f);
  }
  return f;
}

const activeLocale = () => getLocaleState().intlLocale;

/** "December 2026", "ธันวาคม 2569" */
export function formatMonth(month: string, locale: string = activeLocale()): string {
  return dtf(locale, { month: 'long', year: 'numeric' }).format(monthToDate(month));
}

/** "Dec 26", "ธ.ค. 69" */
export function formatMonthShort(month: string, locale: string = activeLocale()): string {
  return dtf(locale, { month: 'short', year: '2-digit' }).format(monthToDate(month));
}

/** Short month name only, for the month picker grid. */
export function formatMonthName(month: string, locale: string = activeLocale()): string {
  return dtf(locale, { month: 'short' }).format(monthToDate(month));
}

/** Year only, in the locale calendar (Buddhist Era for Thai). */
export function formatYear(year: number, locale: string = activeLocale()): string {
  return dtf(locale, { year: 'numeric' }).format(new Date(year, 0, 1));
}

/** "Wed, Dec 9, 2026", "พ. 9 ธ.ค. 2569" */
export function formatDay(iso: string, locale: string = activeLocale()): string {
  return dtf(locale, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(
    parseISODate(iso),
  );
}

/** "Dec 9", "9 ธ.ค." */
export function formatDayShort(iso: string, locale: string = activeLocale()): string {
  return dtf(locale, { day: 'numeric', month: 'short' }).format(parseISODate(iso));
}

/** Whole days from `from` to `to` (both ISO dates), negative when `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  return differenceInCalendarDays(parseISODate(to), parseISODate(from));
}

/** "today", "tomorrow", "in 3 days" in the active locale. */
export function formatRelativeDays(days: number, locale: string = activeLocale()): string {
  return new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(days, 'day');
}

/** "A, B and C" in the active locale. */
export function formatList(items: string[], locale: string = activeLocale()): string {
  return new Intl.ListFormat(locale, { style: 'long', type: 'conjunction' }).format(items);
}

/** Clamp a day of month (1-31) to the last day of the given month and return the ISO date. */
export function clampedDate(month: string, dayOfMonth: number): string {
  const day = Math.min(Math.max(1, dayOfMonth), daysInMonth(month));
  return `${month}-${String(day).padStart(2, '0')}`;
}

/** Add whole days to an ISO date. */
export function addDaysISO(iso: string, n: number): string {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + n);
  return toISODate(d);
}

/** True for a real calendar date written as 'YYYY-MM-DD'. */
export function isValidISODate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(y!, m! - 1, d!);
  return dt.getFullYear() === y && dt.getMonth() === m! - 1 && dt.getDate() === d;
}
