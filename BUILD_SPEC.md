# BUILD_SPEC: Monthly Expense Summary (v1)

> Kickoff prompt for Claude Code:
> "Read BUILD_SPEC.md fully. Build the app end to end following the Build Order. After each phase, run typecheck, lint and tests and fix all errors before moving on. Do not ask me questions; where the spec is silent, choose the simplest option and list your choices in DECISIONS.md. Finish with the Definition of Done checklist."

---

## 1. Product goal

A mobile-first web app that answers one question at a glance: **"Where did my money go this month?"**

- Objective for v1: **Tracking** (record fast, summarize clearly).
- Out of scope for v1: budgeting UI, login, cloud sync, bank connections, slip OCR.
- Success signals: adding an expense takes under 5 seconds; the dashboard is understood without explanation.

## 2. Assumptions (fixed, do not change)

- Single user, data stored locally on the device (no backend, no auth).
- Installable PWA, works fully offline.
- Language and currency are no longer fixed (changed in v1.1). The UI ships in 10 languages (th, en, es, fr, pt, id, de, zh, ja, ko) and 20 display currencies. Both default to the device (Auto) and can be changed in Settings. UI strings live in `src/locales/<code>.json`, one file per language, with English as the source and fallback.
- Dates are stored as ISO strings and displayed with Intl in the active locale. Thai keeps Buddhist Era years.
- Amounts are stored as integer hundredths of the display currency. Changing the currency changes only how amounts are shown; nothing is converted.
- **No em dash characters anywhere** (code, comments, UI copy, docs). Use a hyphen, colon or comma instead.

## 3. Tech stack

Use the latest stable versions.

| Concern | Choice |
|---|---|
| Build | Vite + React + TypeScript (strict) |
| Styling | Tailwind CSS + shadcn/ui |
| Icons | lucide-react |
| Routing | React Router |
| Storage | Dexie (IndexedDB) + `useLiveQuery` for reactivity |
| Forms | react-hook-form + zod |
| Charts | Recharts |
| Dates | date-fns |
| PWA | vite-plugin-pwa (autoUpdate, offline app shell) |
| Tests | Vitest + Testing Library (unit), Playwright (1 smoke flow) |
| Lint | ESLint + Prettier |

No global state library. Dexie live queries are the source of truth.

## 4. Data model

Money is stored as **integer satang** (1 THB = 100 satang) to avoid float errors.

```ts
type ID = string; // crypto.randomUUID()

interface Category {
  id: ID;
  name: string;
  icon: string;        // lucide icon name
  color: string;       // hex
  order: number;
  archived: boolean;   // archived categories hide from pickers but keep history
  createdAt: string;   // ISO
}

interface Transaction {
  id: ID;
  type: 'expense' | 'income'; // v1 UI records 'expense' only; field reserved
  amount: number;             // satang, positive integer
  categoryId: ID;
  date: string;               // 'YYYY-MM-DD'
  note?: string;
  source: 'manual' | 'recurring' | 'import'; // future: 'slip'
  recurringId?: ID;
  createdAt: string;
  updatedAt: string;
}

interface RecurringRule {
  id: ID;
  amount: number;       // satang
  categoryId: ID;
  note?: string;
  dayOfMonth: number;   // 1-31; clamp to last day for short months
  startMonth: string;   // 'YYYY-MM'
  active: boolean;
}

// Created now for Phase 2 (Budgeting). No UI in v1.
interface Budget {
  id: ID;
  month: string;        // 'YYYY-MM'
  categoryId?: ID;      // undefined = overall budget
  amount: number;       // satang
}
```

Dexie schema v1:

```ts
db.version(1).stores({
  categories: 'id, order, archived',
  transactions: 'id, date, categoryId, type, recurringId, [recurringId+date]',
  recurringRules: 'id, active',
  budgets: 'id, month, categoryId, [month+categoryId]',
  meta: 'key', // e.g. lastRecurringRun, seeded
});
```

### Default categories (seed on first launch)

| name | icon | color |
|---|---|---|
| อาหาร | utensils | #F97316 |
| เดินทาง | car | #3B82F6 |
| บ้าน/ที่พัก | home | #8B5CF6 |
| ช้อปปิ้ง | shopping-bag | #EC4899 |
| บิลและค่าบริการ | receipt | #EAB308 |
| สุขภาพ | heart-pulse | #10B981 |
| บันเทิง | gamepad-2 | #06B6D4 |
| อื่นๆ | ellipsis | #64748B |

## 5. Features and acceptance criteria

### F1. Quick add (core)

- A floating "+" button on every main screen opens a bottom sheet.
- Sheet layout: large amount display, custom numeric keypad (0-9, `.`, backspace), category grid (most-used first, top 8), date chip (defaults to today; options: today, yesterday, pick date), optional note field, Save button.
- Amount accepts up to 2 decimals; max 9,999,999.99.
- Save is disabled until amount > 0 and a category is selected.
- Tapping a category after entering the amount may save immediately if the setting "Save on category tap" is on (default: on).
- After save: sheet closes, toast "บันทึกแล้ว" with Undo (5 s).
- AC: from opening the sheet, a typical entry needs amount + 1 tap.

### F2. Categories

- Settings > Categories: list with drag to reorder, add, edit (name, icon from a curated set of ~30 lucide icons, color from a 12-swatch palette).
- Delete: if unused, delete; if used, offer "Archive" or "Move transactions to another category, then delete".
- At least one active category must always exist.

### F3. Monthly dashboard (core)

Route `/`. Month switcher at top (prev / next, tap title to pick month). Sections in order:

1. **Total spent** this month (large number) + delta vs previous month (amount and %, colored up = red, down = green; hide if no previous data).
2. **By category**: donut chart + ranked list (icon, name, amount, % of total, thin progress bar). Tapping a row opens Transactions filtered to that category and month.
3. **Spending pace**: cumulative line chart by day, this month vs last month (last month as dashed gray line). For the current month, stop the line at today.
4. **Highlights**: top category, biggest single expense, average per day, number of transactions.
5. **Recent**: last 5 transactions with "See all".

- Empty month: friendly empty state with "Add first expense" and, only when the whole DB is empty, a "Load sample data" button.
- All aggregation logic lives in pure functions in `src/lib/aggregate.ts` and is unit tested.

### F4. Transactions list

- Route `/transactions`. Grouped by day (sticky day headers with daily total), newest first.
- Filters: month, category (multi-select), text search on note.
- Tap a row to edit in the same bottom sheet as F1. Swipe left (or row menu) to delete with Undo toast.

### F5. Recurring expenses

- Settings > Recurring: CRUD for `RecurringRule`.
- On app start and on window focus, generate missing transactions for every active rule from `startMonth` up to today. Idempotent: never create a duplicate for the same `recurringId` + month.
- Generated transactions are marked `source: 'recurring'` and show a small repeat icon in lists.

### F6. Data portability

- Settings > Data:
  - Export full backup (JSON, includes schema version).
  - Import backup (JSON) with confirm dialog: "Replace all data".
  - Export transactions as CSV (`date,amount,category,note`).
  - Import CSV with the same columns; unknown categories are created automatically; show a preview (first 10 rows + count) before confirm; mark rows `source: 'import'`.
  - Clear all data (double confirm).

### F7. Settings and theme

- Light / dark / system theme.
- Toggle "Save on category tap".
- App version shown at the bottom.

## 6. Screens and navigation

Bottom tab bar (mobile) / left rail (>= 768 px):

1. สรุป (Dashboard) `/`
2. รายการ (Transactions) `/transactions`
3. ตั้งค่า (Settings) `/settings` with sub-pages `/settings/categories`, `/settings/recurring`, `/settings/data`

The quick add FAB floats above the tab bar on screens 1 and 2.

## 7. UX and visual rules

- Mobile-first, design for 375 px width, then scale up (max content width 640 px, centered).
- Numbers: tabular figures, THB formatted as `฿1,234.50`; hide `.00` on dashboard totals.
- Touch targets >= 44 px. Visible focus rings. Charts have text equivalents (the ranked list counts).
- Use category colors only for category identity; use semantic tokens (shadcn) for everything else.
- Every async action shows loading or optimistic UI; every destructive action has Undo or confirm.
- Empty, loading and error states exist for every screen.

## 8. Project structure

```
src/
  app/            # routes and layout (App.tsx, router.tsx)
  components/
    ui/           # shadcn components
    quick-add/    # bottom sheet, keypad, category grid
    dashboard/    # total card, category breakdown, pace chart, highlights
    transactions/ # list, filters, row
    settings/
  db/
    db.ts         # Dexie instance and schema
    seed.ts       # default categories, sample data generator (3 months)
    repo.ts       # CRUD helpers
    recurring.ts  # rule runner (pure logic + db wrapper)
  lib/
    money.ts      # satang <-> THB, formatting
    dates.ts      # month helpers
    aggregate.ts  # pure aggregation functions
    csv.ts        # parse and serialize
    strings.ts    # all Thai UI copy
  hooks/
tests/
  unit/           # money, aggregate, recurring, csv
  e2e/            # smoke.spec.ts
```

## 9. Build order

Run `typecheck`, `lint` and `test` at the end of every phase. Fix everything before continuing.

1. **Scaffold**: Vite, TS strict, Tailwind, shadcn, ESLint/Prettier, Vitest, Playwright, PWA plugin, scripts in package.json.
2. **Data layer**: Dexie schema, seed, repo, `money.ts`, `dates.ts`, unit tests.
3. **App shell**: layout, routing, tab bar, theme.
4. **Quick add** (F1) wired to DB.
5. **Transactions list** (F4).
6. **Dashboard** (F3) with `aggregate.ts` + unit tests.
7. **Categories** (F2).
8. **Recurring** (F5) + unit tests for the runner (month clamping, idempotency).
9. **Data portability** (F6) + CSV unit tests.
10. **Polish**: empty states, sample data, accessibility pass, PWA manifest and icons (simple generated SVG icon), Playwright smoke test.
11. **Docs**: README (setup, scripts, architecture, data model), DECISIONS.md.

## 10. Tests that must exist

- `money`: parse "1,234.5" -> 123450; format 123450 -> "฿1,234.50".
- `aggregate`: totals by month, by category with %, cumulative daily series, delta vs previous month, empty month.
- `recurring`: day 31 in February clamps to 28/29; running twice creates no duplicates; inactive rules skipped.
- `csv`: round trip export -> import equals original; unknown category created.
- e2e smoke: open app, load sample data, add an expense via quick add, see dashboard total update, delete it with undo.

## 11. Definition of Done

- [ ] `npm run dev`, `npm run build`, `npm run preview` all work.
- [ ] `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:e2e` all pass.
- [ ] App installs as PWA and works offline after first load.
- [ ] All features F1 to F7 meet their acceptance criteria.
- [ ] Lighthouse mobile: Performance, Accessibility, Best Practices >= 90.
- [ ] No em dash characters in the repo (`grep -r "—" src` returns nothing).
- [ ] README and DECISIONS.md written.

## 12. Future (do not build, but do not block)

- Phase 2 Budgeting: overall and per-category monthly budgets using the existing `budgets` table, suggested from 3-month averages, 80% alerts.
- Slip OCR for Thai bank transfer slips (`source: 'slip'`).
- Optional cloud sync and sharing (e.g. Supabase) behind the existing repo layer.
