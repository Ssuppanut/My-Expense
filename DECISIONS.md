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
19. **"Most used first"** ranks active categories by all-time transaction count (ties by manual order). The ranking is frozen while the sheet is open so tiles do not move. All active categories are shown (the "See all" toggle was removed in decision 107).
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
70. **The form** uses a text field with the currency symbol for the amount (so it works with any decimal separator), a select for the category, and native date inputs. (Changed in item 83: the back-fill switch is gone.) After saving, the generator runs at once, so a bill due today, or back-filled bills, appear immediately.
71. **"Bills only" filter** on the transactions list is kept in the URL as `rec=1`, like the other filters.

### Vercel

72. **`vercel.json` is kept as it was.** Its rewrite sends every path without a dot to `/index.html` (`/`, `/transactions`, `/subscriptions`, `/settings/...`). Paths with a file extension are never rewritten, so `/assets/*` (including the language chunks such as `assets/de-*.js`), `/sw.js`, `/registerSW.js`, `/workbox-*.js`, `/manifest.webmanifest` and the icons are served as files. This is stricter than the plain `/(.*)` example: a missing asset returns 404 instead of the HTML page, so the service worker never caches HTML under a script URL. The output directory is `dist`. No Vercel settings were changed.

### Tests, sample data and performance

73. **Sample bills.** "Load sample data" also adds 4 bills with localized names: a monthly bill due in 3 days, a monthly bill that ends in 2 months, a paused monthly bill and a yearly bill due in about 2 months. (Changed in item 85: they now record their past charges.)
74. **The end to end test runs on a German device at 375 px** and ends by switching both settings back to Auto. Its last check confirms that amounts are never converted: the ¥1,490 bill recorded on the Japanese screen shows as 1.490 € once the currency is back on Auto (euro).
75. **A test checks every literal `t('...')` key in the source** against `en.json`, in addition to the test that compares all locale files with `en.json`. Together they catch a key that reaches the code but not the translations.
76. **i18next has its own chunk** so the main chunk stays under the 750 kB warning limit, and the Bills form (react-hook-form and zod) loads only when it is first opened. Lighthouse mobile after these changes: Performance 93 to 99 on `/`, `/transactions`, `/subscriptions` and `/settings` (first cold runs can dip to the high 80s; reruns are stable above 90), Accessibility 100 and Best Practices 100. Lighthouse clears storage, so it measures empty screens; an axe scan of every screen with sample data, in light and dark mode, found no issues.

## Change 03

### Borders, Settings and the save on tap toggle

77. **Surfaces instead of borders.** In light mode the page is a light grey (`oklch(0.968 0 0)`) and cards are white; in dark mode the page is darker (`oklch(0.13 0 0)`) than cards (`oklch(0.2 0 0)`). Rows inside a card are separated by 4 px of space. Sticky day headers on Transactions now sit on the page colour, and each day's rows are their own card. The theme colour in the browser chrome follows the page colour.
78. **Overlays keep a shadow, not a border.** Popovers, menus and dialogs float above the page, so they keep a soft shadow to stay distinct; their 1 px border is gone. Bottom sheets use the card colour. Chart tooltips use a shadow instead of a border. Form controls (input, select, outline button, switch, the category filter trigger) keep their borders.
79. **Selected option tiles are filled with the primary colour** (theme, cycle, date chips, category grid, icon picker, the Bills only chip). Unselected tiles have a light grey fill or none.
80. **Theme row.** The segmented control sits under the "Theme" label inside the same row, so the three labels fit at 375 px in all 10 languages; a long label wraps to two lines instead of being cut.
81. **Unused translation keys removed** from all 10 files: `settings.currencyHelp`, `settings.quickAdd`, `settings.manage`, `settings.appearance`, `subscriptions.backfill`, `subscriptions.backfillHint`, and four keys that were already unused (`app.name`, `common.showLess`, `common.options`, `data.csvNewCategories`).
82. **Save on category tap** sits in its own card above the category list, because it only makes sense together with the categories.

### Bills in the Transactions list

83. **Charges always start at the start date.** A new bill gets `generatedThrough` = the day before its start date, and the generator runs right after saving, so a start date in the past records every billing date up to today. The hint under the start date says how to start from the next bill instead.
84. **Fill in past charges** is in every bill's menu (active, paused and ended). It counts the billing dates from the start date up to today (or the end date) that have no transaction with that bill's id and date; with nothing missing it shows a toast instead of the dialog. It ignores pauses, because pauses are not logged, and it can re-create a charge that was deleted on purpose, which the dialog says. After filling, `generatedThrough` moves to the last filled date so the generator never records the same date again (for example after a resume).
85. **Moving the start date earlier** while editing fills only the dates before the old start date. Dates on or after the old start date were already handled by the generator, and a charge the user deleted there must not come back silently. Moving the start date later never deletes recorded charges. Sample bills now use the same rule as new bills, and "Load sample data" runs the generator, so Bills only has data in previous months. The paused sample bill records nothing.
86. **No data migration for existing bills.** Bills created before this change keep their `generatedThrough`; the user runs "Fill in past charges" if they want the older charges.
87. **Coming up this month** appears only with Bills only on. It lists the billing dates of active, not ended bills after today in the shown month, also filtered by the category filter and the search. The rows are links to the Bills tab, shown on a lighter surface in muted text, and never count in any total. A bill due today is not listed there because the generator has already recorded it.
88. **Bills only empty state** (nothing recorded and nothing coming up) explains that bills are recorded on their due date and links to the Bills tab. With a category filter or search active, the usual "no items match" state with Clear filters shows instead.

### Clear a month

89. **"Clear this month"** is a red text button centred under the list. It is shown whenever the month has loaded, even under an empty state, and is disabled when the month has no transactions. The modal shows the count and the total of the expenses being deleted. Radix AlertDialog puts the initial focus on Cancel. On mobile the buttons stack with Delete on top (the existing dialog layout). Undo stays for 10 seconds and puts back the same rows with the same ids.
90. **Dark mode destructive buttons** use a darker red fill (`oklch(0.5 0.2 27)`) so white text keeps a 4.5:1 contrast; the light red stays for destructive text.

### Bottom sheets and the desktop calendar

91. **`useIsDesktop`** uses `matchMedia('(min-width: 768px)')` through `useSyncExternalStore`, so the first render already has the right value. Server rendering (not used) would see mobile.
92. **`ResponsiveMenu` takes a list of actions** (label, icon, destructive) instead of child elements, so one definition renders both the desktop menu and the mobile sheet. In the sheet an action runs after the sheet's close animation ends (with a 450 ms fallback), so a confirm dialog never fights the sheet for focus.
93. **Desktop menus are not modal** and render inside `<main>`. A modal Radix menu hides the rest of the page with `aria-hidden` while open, which axe reports; keyboard focus still moves into the menu and Escape closes it.
94. **The mobile category filter applies each checkbox at once**, like the desktop list; Done closes the sheet and Clear empties the selection. The month picker keeps its year stepper and month grid in the sheet, with 48 px buttons.
95. **Language and currency pickers** were already bottom sheets on every screen size and stay that way. The bill form's category field is a `NativeSelect` and stays native.
96. **The desktop calendar renders in place, not in a portal**, so it works inside the quick add and bill sheets (their focus trap and pointer handling only allow elements inside them). Its buttons are `type="button"` so they never submit the bill form.
97. **Calendar details.** Weekday names come from `Intl.DateTimeFormat`; when a language's short names are longer than 3 characters (Thai, French, Portuguese) the narrow names are shown, and the full name stays the accessible column name. The first day of the week comes from `Intl.Locale` week info, with a CLDR region table for browsers without it. Days outside the shown month are visible in muted text and can be picked. Home and End move to the start and end of the week, in addition to the keys in the spec. When it opens, focus goes to the selected day (or today).
98. **The quick add date chip on desktop** opens the calendar with `max` = today. The bill end date uses `min` = start date. The field shows the date with `formatDay` in the active locale, so Thai shows Buddhist Era years.
99. **Lighthouse mobile after Change 03:** Performance 90 to 96 on `/`, 92 to 94 on `/transactions`, 93 to 94 on `/subscriptions`, 98 to 99 on `/settings`; Accessibility and Best Practices 100. The same Lighthouse run on the previous main build scored 93 and 95 on `/`, so the spread is measurement noise; the main chunk is slightly smaller than before. axe found no issues on every screen with sample data, the bottom sheets, desktop menus, the clear month modal and the desktop calendar, in light and dark mode, in English, German and Thai at 375 px and in English at 1280 px.

## v1.2: keypad calculator, summary and settings polish

100. **Keypad calculator.** The keypad has four columns: digits and a column of `÷ × − +`. The raw input can hold a calculation such as `65+35*2`, with the usual precedence. The display shows `65 + 35 × 2 = $135`. While a calculation is pending, the main button reads `= $135` and resolves it; the next press is Save. A category tap with "Save on category tap" saves the calculated amount directly. Enter and `=` resolve too, and `+ - * / x` work on a physical keyboard.
101. **Calculator rules.** A repeated operator replaces the previous one. An operator on an empty input is ignored, except a leading `-` (a sign). A trailing operator or `.` is ignored when evaluating. The result must be between 0.01 and 999,999,999 (zero, negative, oversized and division by zero are invalid and cannot be saved; the display shows `= ?`). Each number follows the plain amount rules (decimals, 999,999,999 maximum). Currencies without minor units round the result to whole units.
102. **No separate "Total spent" card.** The total moved into the donut, which is larger. The change against last month sits under the donut. The total is also in the chart's text caption for screen readers.
103. **Bills page** has no visible title (kept as a screen reader heading) and uses the same floating `+` as the other pages. The floating `+` also shows while there are no bills, next to the empty state button.
104. **Settings** rows are separated by dividers. Theme opens a bottom sheet like Language and Currency.
105. **Sheets move focus into themselves.** vaul turns off Radix's automatic focus move, which left focus on the button behind the sheet while the page was hidden from assistive technology (the "Blocked aria-hidden" warning). `DrawerContent` now focuses the sheet itself (not a field, so no keyboard pops up) and returns focus to the opener on close. Sheets without a description no longer render a duplicate of the title.
106. **Page title** (`<title>`) follows the language through the `app.title` key. The static title in `index.html` is English.
107. **Category tiles scroll sideways.** In quick add the categories are equal-width tiles in two rows (one row on screens under 700 px high) that scroll horizontally. The strip runs to the right edge of the sheet and the tile width is chosen so that about 4.5 columns show, so the next column is always half visible when there are more than 8 categories. A name wraps between words, up to 2 lines (normal word breaking, so Thai breaks at word boundaries and no word is split into letters); a third line is cut with an ellipsis. The label box is 8 px wider than the tile so a long single word such as "Entertainment" fits. The chosen tile scrolls into view, and `data-vaul-no-drag` stops a sideways swipe from dragging the sheet.
108. **The bill sheet never moves sideways.** Below 768 px its content uses `overflow-x-hidden` and both it and its scroll area use `touch-action: pan-y`; the scroll area also has `overflow-x-hidden`. Desktop does not clip the sheet sideways, because the calendar popover opens inside it. This is a precaution: sideways movement could not be reproduced in Chromium (no content is wider than the sheet at 320 to 412 px), so it targets mobile Safari behavior.
109. **Bill form date fields share one layout.** The first billing date sits in the same flex row as the end date, and the mobile date input has `min-w-0 max-w-full`. A bare `type="date"` input sized with `w-full` can be wider than its container on iPhone. Desktop WebKit and Chromium show both fields at the same width before and after the change, so the iPhone case could not be reproduced here.
110. **The bills summary has no "Next 30 days" figure.** It overlapped with "Due this month" and the two were easy to confuse. The card shows the fixed cost per month, per year and due this month (with the part still to come).
111. **Data stays on the device; Google Drive is planned as an optional extra.** The local database (IndexedDB) is the only store. A later optional "back up to Google Drive" switch would keep a copy in the app's private Drive folder (`appDataFolder`) and never become the main store, so the app works offline and without any account. It needs a Google Cloud project owned by the project owner and is not built yet.
112. **Backup files go through the share sheet on touch devices.** "Export backup" opens the system share sheet when the browser can share files and the main pointer is coarse (phones and tablets), so the file can be saved to Files, iCloud Drive or Google Drive. On a desktop, or when sharing is not possible or fails, it downloads. Closing the share sheet is a cancel: no toast and no backup recorded.
113. **Backup reminder.** The day of the last backup is kept in `meta` (`lastBackupDate`; also set after importing a backup file). A card on Summary asks for a backup when there are at least 5 items and there has been no backup or the last one is 30 days old or more. "Later" hides it for 7 days (`backupSnoozeUntil`). Data > Backup shows the last backup day and a switch that turns the reminder off (`backupRemindOff`). It is not a push notification: it shows when the app is open.
114. **Google Drive backup is optional and manual.** Data > Google Drive lets the user connect their Google account, save the backup to the app's private Drive folder (`appDataFolder`, scope `drive.appdata` only) and restore from it (through the same "replace all data" confirmation as a file import). One file, `my-expense-backup.json`, is replaced on each backup. The local database stays the main store; disconnecting leaves the copy on Drive and revokes the app's access. Nothing contacts Google until the user connects, and the Google sign-in script loads only when a Drive action starts.
115. **Token model, no server.** Sign-in uses Google Identity Services with the in-memory access token (about one hour, never stored). A later action after it expires may open the Google popup again, and the popup needs a click, so Drive actions are buttons, not automatic background syncs. A 401 from Drive triggers one new token request. Closing the popup is silent; a refusal or failure shows a message. The OAuth client ID (public, not a secret) is in `src/lib/googleDrive.ts` and can be overridden with `VITE_GOOGLE_CLIENT_ID`. It works only on the origins registered in Google Cloud (the Vercel domain and `http://localhost:5173`). While the Google Auth Platform app is in Testing, only listed test users can connect and the permission expires every 7 days; move it to In production for lasting use.
116. **First-run welcome screen.** On a device with no data (no items and no bills) and no stored choice, the app shows a full-screen choice instead of the tabs: "On this device" (start right away) or "Connect Google Drive". With Drive: sign in; if the Drive folder has a backup the user is asked "Restore my data" or "Start fresh"; with no backup the app starts fresh, says so, and stays connected. The data always lives on the device; Drive is a copy (decisions 111 and 114). The choice is stored in `localStorage` (`welcomeDone`), not in the database, so clearing all data later does not bring the screen back. Anyone who already has data never sees it (and is marked as done). Closing the Google popup keeps the screen open. Profiles for several people on one device were considered and left out: separate devices and separate Google accounts already keep data apart.
117. **Tests skip the welcome screen by default.** `playwright.config.ts` stores `welcomeDone` for the test origin, and `tests/e2e/welcome.spec.ts` starts from an empty storage state. `tests/e2e/fake-google.ts` is the shared fake Google used by the Drive and welcome specs.
118. **Privacy policy page at `/privacy`.** It is a public page outside the app layout (no tab bar, no welcome screen), so it opens directly from its address, which Google asks for when an app goes to production. It says the data stays on the device, describes the optional Drive permission (`drive.appdata`), carries the Google API Services User Data Policy Limited Use statement, and says there is no tracking or sharing. It follows the app language (10 languages, machine written; the legal wording should be reviewed). Contact is the project's GitHub issue page, so no personal email is published. Linked from Settings, the welcome screen and the Google Drive card. When the text changes, update `PRIVACY_UPDATED` in `src/app/pages/PrivacyPage.tsx`.
119. **The app never stores its own address.** The Google OAuth client ID is tied to the registered origins in Google Cloud, not to the code, so moving to another domain (for example `expense-bill.vercel.app`) needs no code change. It needs the new origin in Google Cloud and the new home page and privacy policy addresses on the Branding page. Data is stored per origin, so a new domain starts empty until a backup is restored.
120. **New app icon: category ring with a plus.** The old icon was a navy tile with a Thai baht sign, which does not fit an app with 20 currencies. The new one is the app's near black (`#171717`, the primary color) with a donut in five category colors (purple, orange, pink, blue, green, starting at the top, clockwise, small gaps) and a white plus in the middle, the same plus as the add button. It has no currency symbol and no text. `scripts/make-icons.mjs` draws it and writes `public/icon.svg` (rounded corners, for browser tabs) and the full square PNGs `pwa-192.png`, `pwa-512.png` and `apple-touch-icon.png` (the OS applies its own mask; the ring stays inside the maskable safe zone). Run `node scripts/make-icons.mjs` after changing the design. The manifest and the static `theme-color` meta use `#171717` to match. Installed copies of the PWA may keep the old icon until reinstalled.
