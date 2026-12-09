import type { Category, RecurringRule, SystemKey, Transaction } from './types';
import { newId } from '@/lib/id';
import {
  addDaysISO,
  addMonths,
  clampedDate,
  currentMonth,
  daysInMonth,
  todayISO,
} from '@/lib/dates';
import { initialGeneratedThrough } from '@/lib/subscriptions';

export interface DefaultCategoryDef {
  systemKey: SystemKey;
  icon: string;
  color: string;
  /** name the v1 app stored for this default, used by the v2 migration */
  legacyThaiName: string;
}

export const DEFAULT_CATEGORY_DEFS: readonly DefaultCategoryDef[] = [
  { systemKey: 'food', icon: 'utensils', color: '#F97316', legacyThaiName: 'อาหาร' },
  { systemKey: 'transport', icon: 'car', color: '#3B82F6', legacyThaiName: 'เดินทาง' },
  { systemKey: 'home', icon: 'home', color: '#8B5CF6', legacyThaiName: 'บ้าน/ที่พัก' },
  { systemKey: 'shopping', icon: 'shopping-bag', color: '#EC4899', legacyThaiName: 'ช้อปปิ้ง' },
  { systemKey: 'bills', icon: 'receipt', color: '#EAB308', legacyThaiName: 'บิลและค่าบริการ' },
  { systemKey: 'health', icon: 'heart-pulse', color: '#10B981', legacyThaiName: 'สุขภาพ' },
  { systemKey: 'entertainment', icon: 'gamepad-2', color: '#06B6D4', legacyThaiName: 'บันเทิง' },
  { systemKey: 'other', icon: 'ellipsis', color: '#64748B', legacyThaiName: 'อื่นๆ' },
];

/** Default categories carry a system key and no name, so their name follows the language. */
export function defaultCategories(now: Date = new Date()): Category[] {
  const createdAt = now.toISOString();
  return DEFAULT_CATEGORY_DEFS.map((c, i) => ({
    id: newId(),
    systemKey: c.systemKey,
    icon: c.icon,
    color: c.color,
    order: i,
    archived: false,
    createdAt,
  }));
}

/** Small deterministic PRNG so sample data is stable for a given seed. */
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface SampleSpec {
  key: SystemKey;
  icon: string;
  perMonth: [number, number];
  /** whole THB, scaled to the active currency */
  amount: [number, number];
  /** chance that an item has no title */
  untitled: number;
  fixedDay?: number;
}

const SAMPLE_SPECS: SampleSpec[] = [
  { key: 'food', icon: 'utensils', perMonth: [25, 35], amount: [45, 350], untitled: 0.2 },
  { key: 'transport', icon: 'car', perMonth: [8, 14], amount: [30, 250], untitled: 0.2 },
  { key: 'home', icon: 'home', perMonth: [1, 1], amount: [8500, 8500], untitled: 0, fixedDay: 1 },
  { key: 'shopping', icon: 'shopping-bag', perMonth: [2, 5], amount: [150, 1800], untitled: 0.2 },
  { key: 'bills', icon: 'receipt', perMonth: [2, 3], amount: [300, 1200], untitled: 0 },
  { key: 'health', icon: 'heart-pulse', perMonth: [0, 2], amount: [120, 900], untitled: 0 },
  { key: 'entertainment', icon: 'gamepad-2', perMonth: [2, 4], amount: [99, 600], untitled: 0 },
  { key: 'other', icon: 'ellipsis', perMonth: [1, 3], amount: [20, 400], untitled: 0.3 },
];

export interface SampleOptions {
  /** sample titles per system key, from the locale file */
  titles?: Partial<Record<SystemKey, string[]>>;
  /** rough factor from THB to the display currency */
  factor?: number;
  /** decimals of the display currency */
  decimals?: number;
}

/** Scale a THB amount and round it to something a person would plausibly pay. Returns hundredths. */
export function scaleSampleAmount(thb: number, factor: number, decimals: number): number {
  const v = thb * factor;
  if (decimals === 0) {
    const step = v >= 10_000 ? 100 : v >= 1000 ? 10 : 1;
    return Math.max(1, Math.round(v / step)) * step * 100;
  }
  if (v >= 100) return Math.round(v) * 100;
  return Math.max(1, Math.round(v * 100));
}

/**
 * Generate 3 months of sample expenses (current month up to today plus the 2 previous months).
 * Categories are matched by system key (then icon), so renamed defaults still work; missing
 * ones are skipped.
 */
export function generateSampleData(
  categories: Category[],
  now: Date = new Date(),
  seed = 42,
  opts: SampleOptions = {},
): Transaction[] {
  const factor = opts.factor ?? 1;
  const decimals = opts.decimals ?? 2;
  const rand = mulberry32(seed);
  const between = (lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));
  const today = todayISO(now);
  const thisMonth = currentMonth(now);
  const stamp = now.toISOString();
  const out: Transaction[] = [];

  for (let back = 2; back >= 0; back--) {
    const month = addMonths(thisMonth, -back);
    const lastDay = back === 0 ? Number(today.slice(8, 10)) : daysInMonth(month);
    for (const spec of SAMPLE_SPECS) {
      const active = categories.filter((c) => !c.archived);
      const cat =
        active.find((c) => c.systemKey === spec.key) ?? active.find((c) => c.icon === spec.icon);
      if (!cat) continue;
      // Scale counts for a partial current month.
      const full = between(spec.perMonth[0], spec.perMonth[1]);
      const count =
        spec.fixedDay !== undefined ? 1 : Math.round((full * lastDay) / daysInMonth(month));
      for (let i = 0; i < count; i++) {
        const day = spec.fixedDay ?? between(1, lastDay);
        const baht = between(spec.amount[0], spec.amount[1]) + (rand() < 0.2 ? 0.5 : 0);
        const titles = opts.titles?.[spec.key] ?? [];
        const untitled = rand() < spec.untitled;
        const title = untitled ? '' : (titles[between(0, titles.length - 1)] ?? '');
        out.push({
          id: newId(),
          type: 'expense',
          amount: scaleSampleAmount(baht, factor, decimals),
          categoryId: cat.id,
          date: clampedDate(month, day),
          ...(title ? { title } : {}),
          source: 'manual',
          createdAt: stamp,
          updatedAt: stamp,
        });
      }
    }
  }
  return out;
}

export type SampleBillKey = 'streaming' | 'phone' | 'gym' | 'insurance';

/**
 * Four sample subscriptions relative to `now`: a monthly bill due in 3 days, a monthly bill
 * with an end date, a paused one and a yearly one. Like any new bill, they record charges from
 * their start date (generatedThrough is the day before), so past months hold bill charges.
 */
export function generateSampleRules(
  categories: Category[],
  now: Date = new Date(),
  opts: Omit<SampleOptions, 'titles'> & { names?: Partial<Record<SampleBillKey, string>> } = {},
): RecurringRule[] {
  const factor = opts.factor ?? 1;
  const decimals = opts.decimals ?? 2;
  const today = todayISO(now);
  const stamp = now.toISOString();
  const active = categories.filter((c) => !c.archived);
  const cat = (key: SystemKey) =>
    active.find((c) => c.systemKey === key) ?? active[active.length - 1];
  /** The same day of month as `today + days`, `monthsBack` months earlier. */
  const startFor = (days: number, monthsBack: number) => {
    const d = addDaysISO(today, days);
    return clampedDate(addMonths(d.slice(0, 7), -monthsBack), Number(d.slice(8, 10)));
  };
  const specs: {
    key: SampleBillKey;
    category: SystemKey;
    thb: number;
    cycle: RecurringRule['cycle'];
    startDate: string;
    endDate?: string;
    status?: RecurringRule['status'];
  }[] = [
    {
      key: 'streaming',
      category: 'entertainment',
      thb: 419,
      cycle: 'monthly',
      startDate: startFor(3, 6),
    },
    {
      key: 'phone',
      category: 'bills',
      thb: 599,
      cycle: 'monthly',
      startDate: startFor(12, 10),
      endDate: addMonths(today.slice(0, 7), 2) + today.slice(7),
    },
    {
      key: 'gym',
      category: 'health',
      thb: 1290,
      cycle: 'monthly',
      startDate: startFor(-4, 4),
      status: 'paused',
    },
    {
      key: 'insurance',
      category: 'health',
      thb: 12000,
      cycle: 'yearly',
      startDate: startFor(60, 12),
    },
  ];
  const out: RecurringRule[] = [];
  for (const s of specs) {
    const c = cat(s.category);
    if (!c) continue;
    out.push({
      id: newId(),
      title: opts.names?.[s.key] ?? '',
      amount: scaleSampleAmount(s.thb, factor, decimals),
      categoryId: c.id,
      cycle: s.cycle,
      startDate: s.startDate,
      ...(s.endDate
        ? { endDate: clampedDate(s.endDate.slice(0, 7), Number(s.endDate.slice(8, 10))) }
        : {}),
      status: s.status ?? 'active',
      generatedThrough: initialGeneratedThrough(s.startDate),
      createdAt: stamp,
      updatedAt: stamp,
    });
  }
  return out;
}
