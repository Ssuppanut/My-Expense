import type { Category, Transaction } from './types';
import { newId } from '@/lib/id';
import { addMonths, clampedDate, currentMonth, daysInMonth, todayISO } from '@/lib/dates';

export const DEFAULT_CATEGORY_DEFS: ReadonlyArray<Pick<Category, 'name' | 'icon' | 'color'>> = [
  { name: 'อาหาร', icon: 'utensils', color: '#F97316' },
  { name: 'เดินทาง', icon: 'car', color: '#3B82F6' },
  { name: 'บ้าน/ที่พัก', icon: 'home', color: '#8B5CF6' },
  { name: 'ช้อปปิ้ง', icon: 'shopping-bag', color: '#EC4899' },
  { name: 'บิลและค่าบริการ', icon: 'receipt', color: '#EAB308' },
  { name: 'สุขภาพ', icon: 'heart-pulse', color: '#10B981' },
  { name: 'บันเทิง', icon: 'gamepad-2', color: '#06B6D4' },
  { name: 'อื่นๆ', icon: 'ellipsis', color: '#64748B' },
];

export function defaultCategories(now: Date = new Date()): Category[] {
  const createdAt = now.toISOString();
  return DEFAULT_CATEGORY_DEFS.map((c, i) => ({
    ...c,
    id: newId(),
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
  icon: string;
  perMonth: [number, number];
  amount: [number, number]; // baht
  notes: string[];
  fixedDay?: number;
}

const SAMPLE_SPECS: SampleSpec[] = [
  {
    icon: 'utensils',
    perMonth: [25, 35],
    amount: [45, 350],
    notes: ['ข้าวกลางวัน', 'กาแฟ', 'มื้อเย็น', ''],
  },
  { icon: 'car', perMonth: [8, 14], amount: [30, 250], notes: ['BTS', 'แท็กซี่', 'น้ำมัน', ''] },
  { icon: 'home', perMonth: [1, 1], amount: [8500, 8500], notes: ['ค่าเช่าห้อง'], fixedDay: 1 },
  { icon: 'shopping-bag', perMonth: [2, 5], amount: [150, 1800], notes: ['เสื้อผ้า', 'ของใช้', ''] },
  { icon: 'receipt', perMonth: [2, 3], amount: [300, 1200], notes: ['ค่าไฟ', 'ค่าน้ำ', 'ค่าเน็ต'] },
  { icon: 'heart-pulse', perMonth: [0, 2], amount: [120, 900], notes: ['ร้านยา', 'หาหมอ'] },
  { icon: 'gamepad-2', perMonth: [2, 4], amount: [99, 600], notes: ['ดูหนัง', 'เกม', 'สตรีมมิ่ง'] },
  { icon: 'ellipsis', perMonth: [1, 3], amount: [20, 400], notes: ['ทำบุญ', ''] },
];

/**
 * Generate 3 months of sample expenses (current month up to today plus the 2 previous months).
 * Categories are matched by icon so renamed defaults still work; missing ones are skipped.
 */
export function generateSampleData(
  categories: Category[],
  now: Date = new Date(),
  seed = 42,
): Transaction[] {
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
      const cat = categories.find((c) => c.icon === spec.icon && !c.archived);
      if (!cat) continue;
      // Scale counts for a partial current month.
      const full = between(spec.perMonth[0], spec.perMonth[1]);
      const count =
        spec.fixedDay !== undefined ? 1 : Math.round((full * lastDay) / daysInMonth(month));
      for (let i = 0; i < count; i++) {
        const day = spec.fixedDay ?? between(1, lastDay);
        const baht = between(spec.amount[0], spec.amount[1]);
        const note = spec.notes[between(0, spec.notes.length - 1)] ?? '';
        out.push({
          id: newId(),
          type: 'expense',
          amount: baht * 100 + (rand() < 0.2 ? 50 : 0),
          categoryId: cat.id,
          date: clampedDate(month, day),
          ...(note ? { note } : {}),
          source: 'manual',
          createdAt: stamp,
          updatedAt: stamp,
        });
      }
    }
  }
  return out;
}
