<div align="center">

<img src="public/icon.svg" alt="My Expense app icon" width="96" height="96" />

# My Expense

**Where did my money go this month?** A fast, private expense tracker that works offline, on your phone or in the browser.

[**Open the app**](https://expense-bill.vercel.app) · [Report a bug](https://github.com/Ssuppanut/My-Expense/issues) · [Privacy](https://expense-bill.vercel.app/privacy)

**English** · [ไทย](docs/README.th.md) · [Deutsch](docs/README.de.md) · [Español](docs/README.es.md) · [Français](docs/README.fr.md) · [Bahasa Indonesia](docs/README.id.md) · [日本語](docs/README.ja.md) · [한국어](docs/README.ko.md) · [Português](docs/README.pt.md) · [中文](docs/README.zh.md)

![PWA](https://img.shields.io/badge/PWA-installable-5a0fc8)
![Offline first](https://img.shields.io/badge/offline-first-171717)
![Languages](https://img.shields.io/badge/languages-10-8b5cf6)
![Currencies](https://img.shields.io/badge/currencies-20-f97316)
![React](https://img.shields.io/badge/React-19-149eca)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)

</div>

<p align="center">
  <img src="docs/screenshots/dashboard-light.png" alt="Monthly summary" width="19%" />
  <img src="docs/screenshots/quick-add.png" alt="Quick add with calculator" width="19%" />
  <img src="docs/screenshots/transactions.png" alt="Items grouped by day" width="19%" />
  <img src="docs/screenshots/bills.png" alt="Bills and subscriptions" width="19%" />
  <img src="docs/screenshots/dashboard-dark.png" alt="Dark theme" width="19%" />
</p>

## What it is

My Expense is a small app for people who want to know where their money goes without spreadsheets, accounts or ads. You type an amount, tap a category, and you are done. The summary shows the month at a glance.

Everything is stored **on your device**. There is no sign-up and no server that holds your data. Backups are optional and under your control.

## Features

- **Add an expense in seconds.** Amount on a custom keypad, then one tap on a category saves it. The keypad is also a calculator (`+ - × ÷`), so `65 + 35 × 2` works. An optional item name suggests earlier names and their category.
- **Monthly summary.** A donut chart with the month total in the middle, the change against last month, a ranked category list, a spending pace chart, highlights and recent items. Move between months with the arrows.
- **Items list.** Grouped by day, with search, category filters, edit, delete with Undo, and "Clear this month" with Undo.
- **Bills and subscriptions.** Monthly or yearly bills with an optional end date, pause and resume, a due date list and a fixed cost summary. A bill is recorded as an expense automatically on each due date, and "Fill in past charges" repairs older months.
- **Your categories.** Edit the default categories or add your own, with icon and color.
- **Backup and move.** Export and import a JSON backup (the share sheet opens on phones), import and export CSV, and get a gentle reminder to back up after 30 days. You can also connect **Google Drive** to keep a copy in a hidden app folder that only this app can read.
- **Made for the whole world.** 10 languages and 20 display currencies that follow your device by default, light, dark or automatic theme, bottom sheets on phones and menus and a big calendar on desktop.
- **Works offline.** It is a PWA: after the first visit everything works without a connection, and it can be installed like a normal app.

## Use it

### In the browser

Open **<https://expense-bill.vercel.app>**. Tap "Load sample data" in the empty summary to look around first.

### Install it on your phone or computer

- **iPhone or iPad (Safari):** Share, then **Add to Home Screen**.
- **Android (Chrome):** menu, then **Install app** (or **Add to Home screen**).
- **Desktop (Chrome or Edge):** the install icon in the address bar.

### Run your own copy

You can clone it and use it right away. You need Node.js 20.19+ or 22.12+ and npm.

```bash
git clone https://github.com/Ssuppanut/My-Expense.git
cd My-Expense
npm install
npm run dev
```

Open <http://localhost:5173>. To publish your own copy, run `npm run build` and upload the `dist/` folder to any static host (Vercel, Netlify, Cloudflare Pages, GitHub Pages and so on). Make every route fall back to `index.html`, as `vercel.json` does for Vercel.

### Google Drive on your own domain

The Google sign-in is tied to the addresses registered in Google Cloud, so the Drive button on another domain needs your own client ID. Everything else works without it.

1. In Google Cloud, enable the **Google Drive API** and create an **OAuth client ID** of type "Web application".
2. Add your site address (and `http://localhost:5173` for development) under **Authorized JavaScript origins**.
3. On the consent screen, add the scope `https://www.googleapis.com/auth/drive.appdata`.
4. Put the client ID in a `.env.local` file: `VITE_GOOGLE_CLIENT_ID=your-id.apps.googleusercontent.com`

## Your data and privacy

- Data lives in your browser's IndexedDB on this device. Clearing the browser data or changing phone removes it, so use a backup.
- The app has no analytics, no ads and no account. Nothing is sent anywhere unless you connect Google Drive.
- With Drive, the app asks only for the `drive.appdata` permission: one backup file in a hidden folder. It cannot see your other Drive files. You can disconnect at any time.
- Data is stored per address, so a copy on a different domain starts empty until you restore a backup.

The full policy is at [/privacy](https://expense-bill.vercel.app/privacy).

## Contributing

Issues and pull requests are welcome. Before you open a pull request, run `npm run typecheck`, `npm run lint`, `npm test` and `npm run test:e2e`, and check both a phone-sized and a desktop-sized screen. When you change text, update all 10 files in `src/locales/`. The repo forbids the em dash character anywhere in source and docs (`npm run lint` checks it).

## Translations

The app and this page come in 10 languages. All translations were written by an AI assistant and need review by native speakers: pull requests that improve a translation are very welcome. See [Adding a language](#adding-a-language).

## For developers

### Scripts

For the end to end tests, install the Playwright browser once with `npx playwright install chromium`.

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

### Architecture

```
src/
  app/            App.tsx, router.tsx, Layout.tsx (tab bar / left rail, FAB), pages/
  components/
    ui/           shadcn style primitives (Radix, vaul drawer, sonner toasts), responsive menu and
                  popover (sheet on mobile), date field and the lazy desktop calendar
    quick-add/    bottom sheet, keypad, category grid, date chips, amount input logic
    dashboard/    category donut with total, pace chart, highlights, recent, backup reminder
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
- **PWA**: `vite-plugin-pwa` with `registerType: 'autoUpdate'` precaches the app shell and every route chunk, so the app works fully offline after the first load and can be installed (manifest with SVG, 192 and 512 px icons, drawn by `scripts/make-icons.mjs`).
- **Performance**: the chart library and settings pages are loaded on demand; the main chunk is React, React Router and Dexie.

### Data model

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

When there are bills, five more columns follow: `bill,cycle,end,status,through`. A row with a `cycle` is a bill (`date` is its first billing date) and an expense row with a `bill` value was recorded by that bill, so importing the file restores both and their link. Files without these columns still import as expenses.

### Adding a language

1. Copy `src/locales/en.json` to `src/locales/<code>.json` (for example `it.json`) and translate every value. Keep the keys and the `{{placeholders}}` exactly as they are. Add the plural forms the language needs (`_one`, `_few`, `_many`, `_other` and so on, as `Intl.PluralRules` reports them).
2. Register it in `src/lib/locale.ts`: add the code to `LANGUAGES`, its own name to `LANGUAGE_NAMES`, a default currency to `LANGUAGE_DEFAULT_CURRENCY` and a regional Intl locale to `LANGUAGE_DEFAULT_LOCALE`. Add any new region to `REGION_CURRENCY` if needed.
3. Run `npm test`. The locale files test fails if a key or placeholder is missing, a value is empty or an em dash slipped in.

The bundle is picked up automatically as a lazy chunk and precached for offline use. Right-to-left languages would also need layout work, which the app does not have yet.

### Testing

- Unit tests run in jsdom with `fake-indexeddb`, so repository, migration and bill generator tests use a real Dexie database. The migration test builds a realistic v1 database and opens it with the v2 schema.
- `smoke.spec.ts` (Thai device) loads sample data, adds an expense via quick add, checks that the dashboard total updates, then undoes it.
- `bills-sheets-calendar.spec.ts` (English device) covers Clear this month (count, Cancel, Delete only that month, Undo), bottom sheets at 375 px and desktop menus and popovers at 1280 px, the desktop calendar in quick add and the bill form, bills recording past charges, Fill in past charges without duplicates, Coming up this month, and the Settings layout with the toggle on Categories. It seeds IndexedDB directly where a test needs older data.
- `locale-subscriptions.spec.ts` (German device, 375 px wide) checks German and EUR from the device, adds an expense with an item name, switches to Japanese and JPY in Settings, checks the tab labels and that no page scrolls sideways, reloads to check the choice persisted, creates a bill and sees it in the due list and summary, pauses it, and switches both settings back to Auto.

All translations were written by an AI assistant and need review by native speakers.

See [DECISIONS.md](./DECISIONS.md) for choices made where the spec was silent.
