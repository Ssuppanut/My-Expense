/**
 * Pure calendar helpers for the desktop date picker. Dates are 'YYYY-MM-DD' strings in local
 * time; weekdays are 0 (Sunday) to 6 (Saturday). Arithmetic only, no formatting here.
 */
import { addDaysISO, addMonths, clampedDate, daysInMonth, parseISODate } from './dates';

// CLDR week data, used when the browser has no Intl.Locale week info.
const SUNDAY_FIRST = new Set(
  (
    'AG AS BD BR BS BT BW BZ CA CO DM DO ET GT GU HK HN ID IL IN JM JP KE KH KR LA MH MM MO MT ' +
    'MX MZ NI NP PA PE PH PK PR PT PY SA SG SV TH TT TW UM US VE VI WS YE ZA ZW'
  ).split(' '),
);
const SATURDAY_FIRST = new Set('AE AF BH DJ DZ EG IQ IR JO KW LY OM QA SD SY'.split(' '));

export function firstDayForRegion(region: string | undefined): number {
  if (region && SUNDAY_FIRST.has(region)) return 0;
  if (region && SATURDAY_FIRST.has(region)) return 6;
  return 1;
}

type WeekInfoLocale = Intl.Locale & {
  getWeekInfo?: () => { firstDay: number };
  weekInfo?: { firstDay: number };
};

/** First day of the week for a locale, from Intl when available (1..7 there, 7 = Sunday). */
export function firstDayOfWeek(locale: string): number {
  try {
    const loc = new Intl.Locale(locale) as WeekInfoLocale;
    const info = loc.getWeekInfo?.() ?? loc.weekInfo;
    if (info && info.firstDay >= 1 && info.firstDay <= 7) return info.firstDay % 7;
    return firstDayForRegion(loc.maximize().region);
  } catch {
    return 1;
  }
}

export function weekdayOf(iso: string): number {
  return parseISODate(iso).getDay();
}

/** Whole weeks covering `month` ('YYYY-MM'), padded with days of the months around it. */
export function monthGrid(month: string, firstDay: number): string[][] {
  const first = `${month}-01`;
  const lead = (weekdayOf(first) - firstDay + 7) % 7;
  const total = Math.ceil((lead + daysInMonth(month)) / 7) * 7;
  const start = addDaysISO(first, -lead);
  const weeks: string[][] = [];
  for (let i = 0; i < total; i += 7) {
    weeks.push(Array.from({ length: 7 }, (_, d) => addDaysISO(start, i + d)));
  }
  return weeks;
}

/** The weekday numbers in display order, starting at `firstDay`. */
export function weekdayOrder(firstDay: number): number[] {
  return Array.from({ length: 7 }, (_, i) => (firstDay + i) % 7);
}

/** Short weekday labels in display order, in the locale's language. */
export function weekdayLabels(locale: string, firstDay: number): { short: string; long: string }[] {
  // 2023-01-01 was a Sunday.
  const days = weekdayOrder(firstDay).map((d) => new Date(2023, 0, 1 + d));
  const fmt = (weekday: 'long' | 'short' | 'narrow') =>
    days.map((date) => new Intl.DateTimeFormat(locale, { weekday }).format(date));
  // Short names that do not fit a 44 px column (Thai: "อาทิตย์") fall back to narrow ones.
  let short = fmt('short');
  if (short.some((s) => s.length > 3)) short = fmt('narrow');
  const long = fmt('long');
  return short.map((s, i) => ({ short: s, long: long[i]! }));
}

export function isDayDisabled(iso: string, min?: string, max?: string): boolean {
  return (!!min && iso < min) || (!!max && iso > max);
}

/** The same day in another month, clamped to that month's last day. */
export function shiftMonths(iso: string, n: number): string {
  return clampedDate(addMonths(iso.slice(0, 7), n), Number(iso.slice(8, 10)));
}

export function clampDate(iso: string, min?: string, max?: string): string {
  if (min && iso < min) return min;
  if (max && iso > max) return max;
  return iso;
}

/** Where keyboard focus goes from `iso`: arrows by day and week, PageUp and PageDown by month. */
export function moveByKey(iso: string, key: string, firstDay: number): string | null {
  switch (key) {
    case 'ArrowLeft':
      return addDaysISO(iso, -1);
    case 'ArrowRight':
      return addDaysISO(iso, 1);
    case 'ArrowUp':
      return addDaysISO(iso, -7);
    case 'ArrowDown':
      return addDaysISO(iso, 7);
    case 'PageUp':
      return shiftMonths(iso, -1);
    case 'PageDown':
      return shiftMonths(iso, 1);
    case 'Home':
      return addDaysISO(iso, -((weekdayOf(iso) - firstDay + 7) % 7));
    case 'End':
      return addDaysISO(iso, 6 - ((weekdayOf(iso) - firstDay + 7) % 7));
    default:
      return null;
  }
}
