# Decisions

Choices made where BUILD_SPEC.md was silent or where tooling forced a choice. Each one aims for the simplest option.

## Tooling

1. **TypeScript 6.0.x instead of 7.x.** TypeScript 7 is the latest release, but `typescript-eslint` (required for the ESLint setup) supports only `<6.1`. 6.0 is the newest version the lint stack supports.
2. **Tailwind CSS v4** via `@tailwindcss/vite`, with shadcn/ui tokens defined in `src/index.css` (`@theme inline`). Dark mode uses a `.dark` class on `<html>`.
3. **shadcn/ui components were written by hand** (same source as the shadcn registry: Radix primitives through the unified `radix-ui` package, `class-variance-authority`, `tailwind-merge`) instead of running the shadcn CLI, to keep the build reproducible without network access to the registry. Only the components that are used exist: button, card, input, label, switch, dialog, alert dialog, drawer (vaul), dropdown menu, popover, sonner toaster, native select and state helpers.
4. **Bottom sheet uses `vaul`** (the shadcn Drawer). Toasts use `sonner` (the shadcn toast).
5. **Drag to reorder uses `@dnd-kit`** with pointer, touch and keyboard sensors (Space, arrow keys, Space).
6. **Playwright is pinned to 1.63.0** to match the browser build available in the development environment. Run `npx playwright install chromium` locally.
7. **Em dash guard**: `npm run lint` also runs `scripts/check-no-emdash.js`, which fails if any source, config or doc file contains U+2014. `BUILD_SPEC.md` is excluded because it quotes the character in its own Definition of Done.
8. **Chunk size warning limit raised to 750 kB.** The main chunk is React DOM, React Router and Dexie (about 216 kB gzip). Recharts and settings pages are split into lazy chunks.

## Data

9. **Default categories are seeded with Dexie `on('populate')`**, which runs exactly once when the database is created. "Clear all data" recreates the defaults so the app is never left without a category.
10. **Settings storage**: "Save on category tap" is stored in the `meta` table (reactive via live query). The theme is stored in `localStorage` so an inline script can apply it before first paint without a flash.
11. **Sample data** covers the current month (up to today) and the 2 previous months, uses a seeded PRNG so it is deterministic, and maps to categories by icon so renamed defaults still receive data. The "Load sample data" button is shown only when the transactions table is empty.
12. **Recurring idempotency** uses two checks: an existing transaction with the same `recurringId` in that month (via the `[recurringId+date]` index), and a `recurringDone` set in `meta` with `ruleId:YYYY-MM` keys. The second check means an occurrence the user deletes is not re-created on the next run. An occurrence is generated only once its date is today or earlier (a rule on day 25 does not create this month's entry on the 9th).
13. **Recurring rules created or re-activated** trigger an immediate run, so past months from `startMonth` are filled in right away.
14. **Deleting a category in use**: "Move transactions to another category, then delete" also moves recurring rules. Usage counts include recurring rules, so a category referenced only by a rule cannot be hard deleted without moving it.
15. **CSV import** matches categories by name, case insensitive and trimmed, including archived categories. New categories get the `ellipsis` icon and a color from a fixed rotation. Rows with an invalid date (must be `YYYY-MM-DD`), amount (positive, at most 2 decimals, commas allowed) or empty category are skipped and counted in the preview. A header row is detected by the presence of `date` and `amount`; without it the column order `date,amount,category,note` is assumed.
16. **CSV export** writes a UTF-8 BOM in the downloaded file so spreadsheet apps show Thai text correctly; the parser strips it. Amounts are plain decimals without grouping (`1234.50`).
17. **Backup import** validates `app`, `schemaVersion` (a newer schema is rejected) and that at least one active category exists, then replaces all tables in one transaction.

## UX

18. **Quick add layout order**: amount display, date chips, category grid, note, keypad, Save. The keypad sits at the bottom for thumb reach; amount and date stay visible above the categories. On short screens the category area scrolls.
19. **"Most used first"** ranks active categories by all-time transaction count (ties by manual order). The ranking is frozen while the sheet is open so tiles do not move. If there are more than 8 active categories a "See all" toggle reveals the rest.
20. **Save on category tap** applies when adding a new expense with an amount above 0. When editing, tapping a category only selects it, and Save confirms.
21. **Edit uses the same sheet**; its toast offers Undo that restores the previous version.
22. **Physical keyboard** works in the quick add sheet on desktop: digits, `.`, Backspace and Enter.
23. **Date picker** uses the native `<input type="date">` (future dates are not allowed). "Pick date" shows the chosen date once selected.
24. **Delta vs previous month** compares the full totals of the two months, including for the current, unfinished month. It is hidden when the previous month has no transactions or a zero total. Up is red, down is green.
25. **Average per day** divides by elapsed days for the current month (today's day of month) and by all days for past months.
26. **Pace chart** shows the previous month only when it has data. The x axis is the day of month; the current month line stops at today.
27. **Month selection and filters live in the URL** (`?month=`, `?cat=`, `?q=`). The current month is the default and is not written to the URL.
28. **Swipe to delete** is enabled on touch and pen input in the transactions list (drag past 96 px). Every row also has a menu with Edit and Delete for mouse and keyboard users. Dashboard "Recent" rows use only the menu to avoid conflicting with page scrolling.
29. **Clear all data double confirm**: a first confirm dialog, then a second that requires typing "ลบ".
30. **Deleting a recurring rule** asks for confirmation and also offers Undo; transactions it already generated are kept.
31. **Charts are decorative for assistive tech** (`aria-hidden`), with text equivalents: the ranked category list, a figure caption with the current and previous cumulative totals, and the highlights.
32. **Desktop layout**: at 768 px and up the tab bar becomes a left rail and content stays centered at max 640 px.
33. **App version** comes from `package.json` (injected at build time as `__APP_VERSION__`).
34. **Fonts** use the system font stack with Thai fallbacks (Noto Sans Thai, Sarabun) so nothing is downloaded and the app works offline from the first load.

## v1.1: languages, currencies, item names and subscriptions

### Git and release

35. **New working branch.** The v1 build is already squash-merged into `main` (commit `6f08415`), so this work branches from `main` on `claude/i18n-subscriptions-1796801770`. The old branch `claude/dazzling-rubin-1jke5c` is still the repository's default branch, so GitHub will not delete it until the default is switched to `main` in the repository settings.

### Languages

36. **Translations are machine-written.** All ten locale files were written by the AI assistant and need review by native speakers before a wide release.
37. **Language and currency settings live in localStorage** (`language`, `currency`), not in IndexedDB, because they must be read synchronously before the first render. The non-English bundle for the chosen language is loaded before React mounts, so there is no flash of English.
38. **Auto currency uses the first valid device tag.** Invalid tags are skipped. If the first valid tag has no mapped region (for example `en-NZ`), the language default is used rather than looking at later tags.
39. **Dates and numbers use a regional locale.** If the device has a tag for the active language with a region (for example `en-GB`), that tag formats dates and numbers; otherwise a default region is used (`th-TH`, `en-US`, `es-419`, `fr-FR`, `pt-BR`, `id-ID`, `de-DE`, `zh-CN`, `ja-JP`, `ko-KR`).
40. **Euro area list** includes Bulgaria, which adopted the euro on 1 January 2026.
41. **Pages remount on a language or currency change.** The page area is keyed by language and currency, so every date and amount is formatted again without a reload. Open sheets on that page close, which is fine because the pickers close after a choice anyway.
42. **Language row secondary text** shows the English word "Language" only when the active language is not English.
43. **Default categories follow the language.** A default category keeps `name` unset. Saving the category form with the localized default name (or an empty name) keeps it unset, so it keeps following the language; any other text is stored and wins from then on.
44. **CSV category matching** is case-insensitive against the displayed name, the English default name ("Bills and services") and the system key (`bills`).
45. **Plurals** use i18next plural suffixes per language: `_one`/`_other` for en and de, `_one`/`_many`/`_other` for es, fr and pt, and `_other` only for th, id, zh, ja and ko.
46. **Fonts** stay system-only. The stack covers Latin, Thai and CJK faces, with `:lang()` overrides for Japanese, Korean and Chinese so each gets its native glyph shapes. Line height is 1.6 for Thai and CJK.

### Currency and money

47. **One stored scale for every currency.** Amounts stay integers in hundredths of the display currency. For JPY, KRW, VND and IDR the keypad hides the decimal key and amounts are shown rounded to whole units; nothing is rounded in storage.
48. **Typed amounts outside the keypad** (the subscription form) accept both "." and "," as the decimal separator when followed by 1 or 2 digits at the end, so "12,5" and "12.5" both work in every language. Three digits after a separator that is not the locale's decimal separator count as grouping ("1,234" is 1234 in English).
49. **Long amounts.** The dashboard total shrinks its font for long values, and the donut center switches to compact notation ("1 Mrd. €") when the full value would not fit. Lists and tooltips always show the full value.
50. **Sample data scaling** uses a rough fixed factor per currency relative to THB (for example 0.03 for USD, 4.3 for JPY), then rounds to plausible prices. These are not exchange rates.
51. **Backups** store the display currency code. Importing a backup switches the currency setting to it. Backups without a currency come from v1 and hold THB amounts, so they set THB.

### Database migration (Dexie version 2)

52. **One upgrade, shared with backups.** The mapping lives in `src/db/migrate.ts` as pure functions. The Dexie version 2 upgrade and the import of a v1 backup both call `migrateV1Data`, so both give the same result. Imported v1 backups are stored as version 2.
53. **generatedThrough for migrated rules** is the latest of: the date of the rule's newest generated transaction, and the newest occurrence the v1 generator had logged as handled (`recurringDone`). The log matters when the user deleted a generated transaction: without it the deleted bill would come back. If neither exists, today is used, as the spec says. The v1 log and last-run keys are removed afterwards.
54. **Day 29 to 31 in v1 rules.** v2 keeps the billing day in the start date. When the v1 day does not exist in the v1 start month (day 31 starting in April), the start date moves to the first month that has that day (May 31), so the rule keeps billing on the 31st where possible instead of the 30th forever.
55. **Default category detection** needs both the old Thai default name and the default icon. A category with a default name but another icon stays custom.
56. **Currency on upgrade.** The upgrade writes `currency = THB` to localStorage only when no currency is stored yet. Fresh installs never run the upgrade, so they stay on Auto.
57. **The old Settings > Recurring screen was removed in this step** together with the v1 generator. The Subscriptions tab that replaces it arrives in step 6 of the same change, so the released app never lacks it.

### Item names (title)

58. **Title field position.** The item name field sits under the amount and date, above the categories, so picking a suggestion can pre-select the category before the category tap. The amount plus one category tap still saves with an empty title.
59. **Suggestions** appear once at least one character is typed and the field has focus: up to 5 earlier titles containing the text (case-insensitive), most recently used first, from the latest 1000 transactions. A title that exactly equals the typed text is not suggested again. Picking one fills the field and selects the category last used with it (if that category is not archived); it does not save on its own.
60. **Rows.** The main text is the title, or the category name when there is no title. The second line holds the category chip, then the date where the row shows one (dashboard Recent), then the repeat or import icon. In the transactions list the date is already in the day header, so it is not repeated on every row.
61. **Edit sheet.** The category shows as a chip with a chevron; tapping it opens the category grid, and picking a category closes the grid again. Save on category tap stays off when editing.
62. **Search** matches the title and the displayed category name, case-insensitive, in any language.
63. **CSV columns** are now `date,amount,title,category`. Import reads columns by header name, accepts `note` as the old name of `title`, and assumes the new column order only for files without a header.

### Subscriptions tab

64. **Tab labels** are short per language (Bills, บิลประจำ, Abos, 定期払い and so on). They are kept on one line and truncate with an ellipsis if a font is unusually wide.
65. **"Next due" includes today.** A bill due today shows under Today even after the generator has recorded it, because that is when it is paid. "Still to come this month" counts only bills after today.
66. **"Next 30 days"** is today plus the following 29 days. "Due this month" counts every billing date in the current calendar month, paid or not.
67. **Ended** means the end date is before today, or no billing date is left up to the end date. "End today" sets the end date to today, so a bill due today is still recorded and the rule moves to Ended.
68. **Rows** show the name (or the category name), the amount, the cycle badge and the due date with a relative countdown from `Intl.RelativeTimeFormat`. The visible switch pauses and resumes; the menu has Edit, Pause or Resume, End today and Delete. Ended rows have no switch. Tapping the row opens Edit. There is no swipe on this list, so it cannot conflict with the switch.
69. **Delete** asks for confirmation and also offers Undo; transactions already recorded are kept.
70. **The form** uses a text field with the currency symbol for the amount (so it works with any decimal separator), a select for the category, and native date inputs. The back-fill switch only appears when creating a bill whose start date is before today. After saving, the generator runs at once, so a bill due today, or back-filled bills, appear immediately.
71. **"Bills only" filter** on the transactions list is kept in the URL as `rec=1`, like the other filters.

### Vercel

72. **`vercel.json` is kept as it was.** Its rewrite sends every path without a dot to `/index.html` (`/`, `/transactions`, `/subscriptions`, `/settings/...`). Paths with a file extension are never rewritten, so `/assets/*` (including the language chunks such as `assets/de-*.js`), `/sw.js`, `/registerSW.js`, `/workbox-*.js`, `/manifest.webmanifest` and the icons are served as files. This is stricter than the plain `/(.*)` example: a missing asset returns 404 instead of the HTML page, so the service worker never caches HTML under a script URL. The output directory is `dist`. No Vercel settings were changed.

### Tests, sample data and performance

73. **Sample bills.** "Load sample data" also adds 4 bills with localized names: a monthly bill due in 3 days, a monthly bill that ends in 2 months, a paused monthly bill and a yearly bill due in about 2 months. Their `generatedThrough` is today, because the sample expenses already cover the past.
74. **The end to end test runs on a German device at 375 px** and ends by switching both settings back to Auto. Its last check confirms that amounts are never converted: the ¥1,490 bill recorded on the Japanese screen shows as 1.490 € once the currency is back on Auto (euro).
75. **A test checks every literal `t('...')` key in the source** against `en.json`, in addition to the test that compares all locale files with `en.json`. Together they catch a key that reaches the code but not the translations.
76. **i18next has its own chunk** so the main chunk stays under the 750 kB warning limit, and the Bills form (react-hook-form and zod) loads only when it is first opened. Lighthouse mobile after these changes: Performance 93 to 99 on `/`, `/transactions`, `/subscriptions` and `/settings` (first cold runs can dip to the high 80s; reruns are stable above 90), Accessibility 100 and Best Practices 100. Lighthouse clears storage, so it measures empty screens; an axe scan of every screen with sample data, in light and dark mode, found no issues.
