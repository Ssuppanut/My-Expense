# My Expense: Monthly Expense Summary

A mobile-first, offline-first PWA that answers one question at a glance: **"Where did my money go this month?"**

- Record an expense in seconds: amount on a custom keypad, then one tap on a category.
- Monthly dashboard: total with change vs last month, category donut and ranked list, cumulative spending pace, highlights and recent items.
- Transactions list grouped by day with filters, edit, swipe or menu delete with Undo.
- Categories, recurring expenses, JSON backup, CSV import and export.
- Thai UI, THB only, dates in `th-TH` (Buddhist Era). Everything stays on the device (IndexedDB). No account, no server.

## Setup

Requirements: Node.js 20.19+ or 22.12+ and npm.

```bash
npm install
npm run dev
```

Open http://localhost:5173. For the end to end test, install the Playwright browser once:

```bash
npx playwright install chromium
```

## Scripts

| Script              | What it does                                                                       |
| ------------------- | ---------------------------------------------------------------------------------- |
| `npm run dev`       | Vite dev server with HMR                                                           |
| `npm run build`     | Type check (`tsc -b`) and production build to `dist/` including the service worker |
| `npm run preview`   | Serve the production build (test the PWA and offline mode here)                    |
| `npm run typecheck` | TypeScript strict check for app, unit tests and configs                            |
| `npm run lint`      | ESLint, Prettier check and a repo scan that fails on em dash characters            |
| `npm run format`    | Prettier write                                                                     |
| `npm test`          | Vitest unit tests (`tests/unit`)                                                   |
| `npm run test:e2e`  | Playwright smoke test (`tests/e2e`), builds and serves the app automatically       |

## Architecture

```
src/
  app/            App.tsx, router.tsx, Layout.tsx (tab bar / left rail, FAB), pages/
  components/
    ui/           shadcn style primitives (Radix, vaul drawer, sonner toasts)
    quick-add/    bottom sheet, keypad, category grid, date chips, amount input logic
    dashboard/    total card, category breakdown, pace chart, highlights, recent
    transactions/ row (swipe and menu delete), category filter, delete with undo
    settings/     page header, category and recurring dialogs
  db/
    db.ts         Dexie instance and schema v1, seeds default categories on create
    seed.ts       default categories and the 3 month sample data generator
    repo.ts       CRUD helpers, backup import/export, CSV import, clear all
    recurring.ts  pure planner + idempotent DB runner
  lib/
    money.ts      satang <-> THB parsing and formatting
    dates.ts      month helpers and Thai date formatting
    aggregate.ts  pure aggregation functions used by the dashboard and list
    csv.ts        CSV parse and serialize
    strings.ts    all Thai UI copy
  hooks/          live query hooks, theme, month URL param, recurring runner
tests/
  unit/           money, dates, aggregate, recurring, csv, repo, keypad input
  e2e/            smoke.spec.ts
```

Key ideas:

- **Dexie live queries are the source of truth.** Components read with `useLiveQuery` and write through `src/db/repo.ts`. There is no global state library; any write re-renders every view that depends on it.
- **Pure logic is separated from I/O.** Aggregations (`lib/aggregate.ts`), CSV (`lib/csv.ts`), money and dates, and the recurring planner (`planRecurring`) are pure and unit tested. The repo layer is the only place that touches IndexedDB, which keeps the door open for a sync backend later.
- **URL holds view state.** The selected month (`?month=YYYY-MM`) and transaction filters (`?cat=`, `?q=`) live in the URL, so dashboard rows can deep link into a filtered list and state survives reloads.
- **Recurring runner** runs on app start, on window focus and when the page becomes visible. It runs inside one Dexie read-write transaction and a module level in-flight guard, so concurrent calls cannot create duplicates.
- **PWA**: `vite-plugin-pwa` with `registerType: 'autoUpdate'` precaches the app shell and every route chunk, so the app works fully offline after the first load and can be installed (manifest with SVG, 192 and 512 px icons).
- **Performance**: the chart library and settings pages are loaded on demand; the main chunk is React, React Router and Dexie.

## Data model

All money is stored as **integer satang** (1 THB = 100 satang). Dates are `YYYY-MM-DD` strings, months are `YYYY-MM`, timestamps are ISO strings.

| Table            | Indexes                                                       | Notes                                                                                                                                                                                          |
| ---------------- | ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `categories`     | `id, order, archived`                                         | `name`, `icon` (lucide name), `color` (hex), `order`, `archived`, `createdAt`. Archived categories are hidden from pickers but keep their history. At least one active category always exists. |
| `transactions`   | `id, date, categoryId, type, recurringId, [recurringId+date]` | `type` is `'expense'` (income is reserved), `amount` in satang, `source` is `'manual'`, `'recurring'` or `'import'`, optional `note` and `recurringId`.                                        |
| `recurringRules` | `id, active`                                                  | `amount`, `categoryId`, `note`, `dayOfMonth` (1 to 31, clamped to the last day of short months), `startMonth`, `active`.                                                                       |
| `budgets`        | `id, month, categoryId, [month+categoryId]`                   | Reserved for Phase 2 budgeting. No UI in v1.                                                                                                                                                   |
| `meta`           | `key`                                                         | `seeded`, `saveOnCategoryTap`, `recurringDone` (handled rule+month keys), `lastRecurringRun`.                                                                                                  |

Backup files (`my-expense-backup-YYYY-MM-DD.json`) contain `{ app, schemaVersion, exportedAt, data: { categories, transactions, recurringRules, budgets, meta } }`. Importing replaces all data after a confirm dialog.

CSV files use the columns `date,amount,category,note`, with `amount` as a plain THB decimal (for example `1234.50`). Import shows a preview of the first 10 rows and a count, creates unknown categories automatically and marks rows `source: 'import'`.

## Testing

- Unit tests run in jsdom with `fake-indexeddb`, so repository and recurring tests use a real Dexie database.
- The Playwright smoke test opens the app, loads sample data, adds an expense via quick add, checks that the dashboard total updates, then undoes it and checks that the total returns.

See [DECISIONS.md](./DECISIONS.md) for choices made where the spec was silent.
