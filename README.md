# My Expense: Monthly Expense Summary

A mobile-first, offline-first PWA that answers one question at a glance: **"Where did my money go this month?"**

- Record an expense in seconds: amount on a custom keypad, then one tap on a category. An optional item name suggests earlier names and their category.
- Monthly dashboard: total with change vs last month, category donut and ranked list, cumulative spending pace, highlights and recent items.
- Transactions list grouped by day with search (item name or category), category and "bills only" filters, edit, swipe or menu delete with Undo, and "Clear this month" with Undo. With "bills only" on, bills still due this month are listed under "Coming up this month".
- Bills tab for subscriptions and regular bills: monthly or yearly, optional end date, pause and resume, a due date list and a fixed cost summary. Bills are recorded as expenses automatically on every due date from their start date, and "Fill in past charges" repairs bills that are missing older charges.
- Categories (with the "save when a category is tapped" setting), JSON backup, CSV import and export.
- On phones, menus and pickers open as bottom sheets; on screens 768 px and wider they open as menus and popovers, and date fields use a large calendar.
- 10 languages (Thai, English, Spanish, French, Portuguese, Indonesian, German, Chinese, Japanese, Korean) and 20 display currencies, both following the device by default. Everything stays on the device (IndexedDB). No account, no server.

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
| `npm run test:e2e`  | Playwright end to end tests (`tests/e2e`), builds and serves the app automatically |

## Architecture

```
src/
  app/            App.tsx, router.tsx, Layout.tsx (tab bar / left rail, FAB), pages/
  components/
    ui/           shadcn style primitives (Radix, vaul drawer, sonner toasts), responsive menu and
                  popover (sheet on mobile), date field and the lazy desktop calendar
    quick-add/    bottom sheet, keypad, category grid, date chips, amount input logic
    dashboard/    total card, category breakdown, pace chart, highlights, recent
    transactions/ row (swipe and menu delete), category filter, delete with undo
    settings/     page header, category dialogs, language and currency pickers
    subscriptions/ bill form sheet
  db/
    db.ts         Dexie instance, schema v1 and v2 with the one v2 upgrade
    migrate.ts    pure v1 to v2 mapping, shared by the upgrade and v1 backup import
    seed.ts       default categories, sample expenses and sample bills
    repo.ts       CRUD helpers, bills, backup import/export, CSV import, clear all
    subscriptions.ts  forward-only bill generator (one Dexie transaction)
  i18n/           i18next setup, lazy language bundles, locale switching
  locales/        <code>.json per language, grouped by screen; en.json is the source
  lib/
    locale.ts     supported languages and currencies, device resolution (pure)
    settings.ts   language and currency settings in localStorage, small store
    money.ts      Intl currency formatting, parsing, compact notation
    dates.ts      date arithmetic (date-fns) and Intl formatting
    subscriptions.ts  pure cycle math, due dates, totals, missing and upcoming charges
    calendar.ts   pure calendar grid, week start and keyboard moves for the date picker
    categories.ts display names of default categories, CSV matching keys
    titles.ts     item name suggestions
    aggregate.ts  pure aggregation functions used by the dashboard and list
    csv.ts        CSV parse and serialize
  hooks/          live query hooks, locale, theme, month URL param, bill runner, useIsDesktop
tests/
  unit/           locale, locale files, money, dates, aggregate, subscriptions, migration, csv, repo, keypad, titles, categories, calendar, useIsDesktop
  e2e/            smoke.spec.ts (Thai), locale-subscriptions.spec.ts (German, Japanese, bills),
                  bills-sheets-calendar.spec.ts (English, 375 and 1280 px)
```

Key ideas:

- **Dexie live queries are the source of truth.** Components read with `useLiveQuery` and write through `src/db/repo.ts`. There is no global state library; any write re-renders every view that depends on it.
- **Pure logic is separated from I/O.** Aggregations (`lib/aggregate.ts`), CSV (`lib/csv.ts`), money and dates, locale resolution (`lib/locale.ts`) and bill date math (`lib/subscriptions.ts`) are pure and unit tested. The repo layer is the only place that touches IndexedDB, which keeps the door open for a sync backend later.
- **URL holds view state.** The selected month (`?month=YYYY-MM`) and transaction filters (`?cat=`, `?q=`, `?rec=1`) live in the URL, so dashboard rows can deep link into a filtered list and state survives reloads.
- **Bill generator** runs on app start, on window focus and when the page becomes visible. For each active bill it records every billing date after `generatedThrough` up to today (or the end date), then moves `generatedThrough` forward, inside one Dexie transaction. Because it only moves forward, running it twice never duplicates and a deleted transaction is never re-created. Pausing skips a bill; resuming does not back-fill.
- **Languages and currencies** are resolved from `navigator.languages` when set to Auto (see `lib/locale.ts`). The choice is stored in localStorage and read synchronously before the first render, and the language bundle is loaded before React mounts, so there is no flash of another language. Non-English bundles are separate chunks that the service worker precaches, so switching works offline. Dates, numbers, relative times and lists are formatted with Intl.
- **PWA**: `vite-plugin-pwa` with `registerType: 'autoUpdate'` precaches the app shell and every route chunk, so the app works fully offline after the first load and can be installed (manifest with SVG, 192 and 512 px icons).
- **Performance**: the chart library and settings pages are loaded on demand; the main chunk is React, React Router and Dexie.

## Data model

All money is stored as **integer hundredths** of the display currency (value x 100), whatever the currency. Changing the currency only changes how amounts are shown; nothing is converted. Currencies without minor units (JPY, KRW, VND, IDR) are shown rounded to whole units. Dates are `YYYY-MM-DD` strings, months are `YYYY-MM`, timestamps are ISO strings.

| Table            | Indexes                                                       | Notes                                                                                                                                                                                                                                         |
| ---------------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `categories`     | `id, order, archived`                                         | optional `name`, optional `systemKey` (built-in defaults), `icon` (lucide name), `color` (hex), `order`, `archived`, `createdAt`. A default without `name` shows its name in the active language. At least one active category always exists. |
| `transactions`   | `id, date, categoryId, type, recurringId, [recurringId+date]` | `type` is `'expense'` (income is reserved), `amount` in satang, `source` is `'manual'`, `'recurring'` or `'import'`, optional `title` and `recurringId`.                                                                                      |
| `recurringRules` | `id, status`                                                  | Bills: `title`, `amount`, `categoryId`, `cycle` (`monthly` or `yearly`), `startDate` (first billing date; day and month repeat from it), optional `endDate`, `status` (`active` or `paused`), `generatedThrough`, `createdAt`, `updatedAt`.   |
| `budgets`        | `id, month, categoryId, [month+categoryId]`                   | Reserved for Phase 2 budgeting. No UI in v1.                                                                                                                                                                                                  |
| `meta`           | `key`                                                         | `seeded`, `saveOnCategoryTap`.                                                                                                                                                                                                                |

The database is at schema version 2. The single v2 upgrade turns notes into titles, gives untouched Thai default categories a `systemKey`, converts v1 recurring rules to bills and sets the currency to THB for existing installs (see DECISIONS.md).

Backup files (`my-expense-backup-YYYY-MM-DD.json`) contain `{ app, schemaVersion, exportedAt, currency, data: { categories, transactions, recurringRules, budgets, meta } }`. Importing replaces all data after a confirm dialog and applies the backup's currency. v1 backups are still accepted and go through the same mapping as the upgrade.

CSV files use the columns `date,amount,title,category` and stay language independent: English headers, `amount` as a plain dot decimal (for example `1234.50`) and no currency symbols. Import also accepts the old `note` header. Categories match case-insensitively by displayed name, English default name or system key. Import shows a preview of the first 10 rows and a count, creates unknown categories automatically and marks rows `source: 'import'`.

## Adding a language

1. Copy `src/locales/en.json` to `src/locales/<code>.json` (for example `it.json`) and translate every value. Keep the keys and the `{{placeholders}}` exactly as they are. Add the plural forms the language needs (`_one`, `_few`, `_many`, `_other` and so on, as `Intl.PluralRules` reports them).
2. Register it in `src/lib/locale.ts`: add the code to `LANGUAGES`, its own name to `LANGUAGE_NAMES`, a default currency to `LANGUAGE_DEFAULT_CURRENCY` and a regional Intl locale to `LANGUAGE_DEFAULT_LOCALE`. Add any new region to `REGION_CURRENCY` if needed.
3. Run `npm test`. The locale files test fails if a key or placeholder is missing, a value is empty or an em dash slipped in.

The bundle is picked up automatically as a lazy chunk and precached for offline use. Right-to-left languages would also need layout work, which the app does not have yet.

## Testing

- Unit tests run in jsdom with `fake-indexeddb`, so repository, migration and bill generator tests use a real Dexie database. The migration test builds a realistic v1 database and opens it with the v2 schema.
- `smoke.spec.ts` (Thai device) loads sample data, adds an expense via quick add, checks that the dashboard total updates, then undoes it.
- `bills-sheets-calendar.spec.ts` (English device) covers Clear this month (count, Cancel, Delete only that month, Undo), bottom sheets at 375 px and desktop menus and popovers at 1280 px, the desktop calendar in quick add and the bill form, bills recording past charges, Fill in past charges without duplicates, Coming up this month, and the Settings layout with the toggle on Categories. It seeds IndexedDB directly where a test needs older data.
- `locale-subscriptions.spec.ts` (German device, 375 px wide) checks German and EUR from the device, adds an expense with an item name, switches to Japanese and JPY in Settings, checks the tab labels and that no page scrolls sideways, reloads to check the choice persisted, creates a bill and sees it in the due list and summary, pauses it, and switches both settings back to Auto.

All translations were written by an AI assistant and need review by native speakers.

See [DECISIONS.md](./DECISIONS.md) for choices made where the spec was silent.
