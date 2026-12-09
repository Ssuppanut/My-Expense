/**
 * Pure date math and totals for subscriptions (recurring bills). No database access here.
 * All dates are 'YYYY-MM-DD' strings in local time.
 */
import type { RecurringCycle, RecurringRule } from '@/db/types';
import { addDaysISO, addMonths, clampedDate, monthRange } from './dates';

/** Months between two occurrences, per cycle. Add a cycle here to support it everywhere. */
const CYCLE_MONTHS: Record<RecurringCycle, number> = { monthly: 1, yearly: 12 };

/**
 * The nth occurrence (n = 0 is the start date). The day of month comes from the start date and
 * is clamped to the last day of shorter months (31 -> 30, Feb 29 -> Feb 28 in common years).
 */
export function occurrenceDate(startDate: string, cycle: RecurringCycle, n: number): string {
  const month = addMonths(startDate.slice(0, 7), n * CYCLE_MONTHS[cycle]);
  return clampedDate(month, Number(startDate.slice(8, 10)));
}

type Schedule = Pick<RecurringRule, 'startDate' | 'cycle' | 'endDate'>;

/** Occurrences in the inclusive range [from, to], never past the end date. */
export function occurrencesInRange(rule: Schedule, from: string, to: string): string[] {
  const last = rule.endDate && rule.endDate < to ? rule.endDate : to;
  if (last < from || last < rule.startDate) return [];
  const step = CYCLE_MONTHS[rule.cycle];
  const monthsToFrom =
    (Number(from.slice(0, 4)) - Number(rule.startDate.slice(0, 4))) * 12 +
    (Number(from.slice(5, 7)) - Number(rule.startDate.slice(5, 7)));
  // Start one step early so a clamped date in the month before `from` is never skipped.
  let n = Math.max(0, Math.floor(monthsToFrom / step) - 1);
  const out: string[] = [];
  for (;;) {
    const date = occurrenceDate(rule.startDate, rule.cycle, n++);
    if (date > last) break;
    if (date >= from) out.push(date);
  }
  return out;
}

/** Occurrences the generator should create: after `generatedThrough`, up to today. */
export function dueOccurrences(rule: RecurringRule, today: string): string[] {
  if (rule.status !== 'active') return [];
  return occurrencesInRange(rule, addDaysISO(rule.generatedThrough, 1), today);
}

/** True once the end date has passed or no billing date is left before it. */
export function isEnded(rule: RecurringRule, today: string): boolean {
  if (!rule.endDate) return false;
  if (rule.endDate < today) return true;
  return occurrencesInRange(rule, today, rule.endDate).length === 0;
}

/** Active and not ended: the rules that still bill. */
export function isLive(rule: RecurringRule, today: string): boolean {
  return rule.status === 'active' && !isEnded(rule, today);
}

/**
 * Next billing date on or after today, or null when the rule is paused or has ended.
 * A bill due today counts as due today even if it was already recorded.
 */
export function nextDueDate(rule: RecurringRule, today: string): string | null {
  if (!isLive(rule, today)) return null;
  const horizon = addDaysISO(today, 366 * CYCLE_MONTHS[rule.cycle]);
  return occurrencesInRange(rule, today, horizon)[0] ?? null;
}

/** Amount per month: yearly bills count as a twelfth. Not rounded, so sums stay exact. */
export function monthlyEquivalent(rule: Pick<RecurringRule, 'amount' | 'cycle'>): number {
  return rule.amount / CYCLE_MONTHS[rule.cycle];
}

export interface SubscriptionSummary {
  /** fixed cost per month: monthly amounts plus yearly amounts divided by 12 */
  perMonth: number;
  /** perMonth times 12 */
  perYear: number;
  /** bills actually due in the current calendar month */
  dueThisMonth: number;
  /** the part of dueThisMonth that falls after today */
  remainingThisMonth: number;
  /** bills due from today through the next 29 days (30 days in all) */
  next30Days: number;
}

export function summarize(rules: RecurringRule[], today: string): SubscriptionSummary {
  const live = rules.filter((r) => isLive(r, today));
  const { start, end } = monthRange(today.slice(0, 7));
  const in30 = addDaysISO(today, 29);
  const tomorrow = addDaysISO(today, 1);
  const sumIn = (from: string, to: string) =>
    live.reduce((s, r) => s + occurrencesInRange(r, from, to).length * r.amount, 0);
  const perMonthExact = live.reduce((s, r) => s + monthlyEquivalent(r), 0);
  return {
    perMonth: Math.round(perMonthExact),
    perYear: Math.round(perMonthExact * 12),
    dueThisMonth: sumIn(start, end),
    remainingThisMonth: sumIn(tomorrow, end),
    next30Days: sumIn(today, in30),
  };
}

export type DueGroup = 'today' | 'week' | 'month' | 'later';

/** Which section of the due list a date belongs to. */
export function dueGroup(due: string, today: string): DueGroup {
  if (due === today) return 'today';
  if (due <= addDaysISO(today, 7)) return 'week';
  if (due.slice(0, 7) === today.slice(0, 7)) return 'month';
  return 'later';
}

/** generatedThrough for a new rule: back-fill from the start date, or only from today on. */
export function initialGeneratedThrough(startDate: string, today: string, backfill: boolean) {
  const dayBeforeStart = addDaysISO(startDate, -1);
  if (backfill) return dayBeforeStart;
  const yesterday = addDaysISO(today, -1);
  return dayBeforeStart > yesterday ? dayBeforeStart : yesterday;
}

/** generatedThrough after resuming: missed periods while paused are not back-filled. */
export function resumedGeneratedThrough(generatedThrough: string, today: string): string {
  const yesterday = addDaysISO(today, -1);
  return generatedThrough > yesterday ? generatedThrough : yesterday;
}
