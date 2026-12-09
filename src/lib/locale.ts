/**
 * Supported languages and currencies, and the pure functions that resolve
 * 'auto' settings from the device language list. No DOM access here.
 */

export const LANGUAGES = ['th', 'en', 'es', 'fr', 'pt', 'id', 'de', 'zh', 'ja', 'ko'] as const;
export type LangCode = (typeof LANGUAGES)[number];

/** Each language listed by its own name. */
export const LANGUAGE_NAMES: Record<LangCode, string> = {
  th: 'ไทย',
  en: 'English',
  es: 'Español',
  fr: 'Français',
  pt: 'Português',
  id: 'Bahasa Indonesia',
  de: 'Deutsch',
  zh: '中文',
  ja: '日本語',
  ko: '한국어',
};

export const CURRENCIES = [
  'THB',
  'USD',
  'GBP',
  'EUR',
  'BRL',
  'IDR',
  'CNY',
  'JPY',
  'KRW',
  'MXN',
  'SGD',
  'MYR',
  'VND',
  'PHP',
  'INR',
  'AUD',
  'CAD',
  'CHF',
  'HKD',
  'TWD',
] as const;
export type CurrencyCode = (typeof CURRENCIES)[number];

export type LanguageSetting = 'auto' | LangCode;
export type CurrencySetting = 'auto' | CurrencyCode;

/** Currencies shown without minor units. */
export const ZERO_DECIMAL_CURRENCIES: ReadonlySet<CurrencyCode> = new Set([
  'JPY',
  'KRW',
  'VND',
  'IDR',
]);

export function currencyDecimals(currency: CurrencyCode): 0 | 2 {
  return ZERO_DECIMAL_CURRENCIES.has(currency) ? 0 : 2;
}

/** Current euro area members (including Bulgaria from 2026). */
const EURO_AREA = [
  'AT',
  'BE',
  'BG',
  'HR',
  'CY',
  'EE',
  'FI',
  'FR',
  'DE',
  'GR',
  'IE',
  'IT',
  'LV',
  'LT',
  'LU',
  'MT',
  'NL',
  'PT',
  'SK',
  'SI',
  'ES',
];

export const REGION_CURRENCY: Readonly<Record<string, CurrencyCode>> = {
  TH: 'THB',
  US: 'USD',
  GB: 'GBP',
  BR: 'BRL',
  ID: 'IDR',
  CN: 'CNY',
  JP: 'JPY',
  KR: 'KRW',
  MX: 'MXN',
  SG: 'SGD',
  MY: 'MYR',
  VN: 'VND',
  PH: 'PHP',
  IN: 'INR',
  AU: 'AUD',
  CA: 'CAD',
  CH: 'CHF',
  LI: 'CHF',
  HK: 'HKD',
  TW: 'TWD',
  ...Object.fromEntries(EURO_AREA.map((r) => [r, 'EUR' as const])),
};

export const LANGUAGE_DEFAULT_CURRENCY: Record<LangCode, CurrencyCode> = {
  th: 'THB',
  en: 'USD',
  es: 'EUR',
  fr: 'EUR',
  pt: 'BRL',
  id: 'IDR',
  de: 'EUR',
  zh: 'CNY',
  ja: 'JPY',
  ko: 'KRW',
};

/** Intl locale used when the device gives no regional tag for the active language. */
export const LANGUAGE_DEFAULT_LOCALE: Record<LangCode, string> = {
  th: 'th-TH',
  en: 'en-US',
  es: 'es-419',
  fr: 'fr-FR',
  pt: 'pt-BR',
  id: 'id-ID',
  de: 'de-DE',
  zh: 'zh-CN',
  ja: 'ja-JP',
  ko: 'ko-KR',
};

/** Rough value of 1 THB in each currency, only used to scale sample data. */
export const SAMPLE_FACTOR_FROM_THB: Record<CurrencyCode, number> = {
  THB: 1,
  USD: 0.03,
  GBP: 0.023,
  EUR: 0.027,
  BRL: 0.16,
  IDR: 480,
  CNY: 0.21,
  JPY: 4.3,
  KRW: 40,
  MXN: 0.55,
  SGD: 0.039,
  MYR: 0.13,
  VND: 750,
  PHP: 1.7,
  INR: 2.5,
  AUD: 0.045,
  CAD: 0.041,
  CHF: 0.025,
  HKD: 0.23,
  TWD: 0.95,
};

export function isLangCode(v: unknown): v is LangCode {
  return typeof v === 'string' && (LANGUAGES as readonly string[]).includes(v);
}

export function isCurrencyCode(v: unknown): v is CurrencyCode {
  return typeof v === 'string' && (CURRENCIES as readonly string[]).includes(v);
}

function baseLanguage(tag: string): string | undefined {
  try {
    return new Intl.Locale(tag).language.toLowerCase();
  } catch {
    return undefined;
  }
}

/** First device language whose base language is supported (zh-TW, zh-HK map to zh), else en. */
export function resolveLanguage(
  setting: LanguageSetting,
  deviceLanguages: readonly string[],
): LangCode {
  if (setting !== 'auto') return setting;
  for (const tag of deviceLanguages) {
    const base = baseLanguage(tag);
    if (isLangCode(base)) return base;
  }
  return 'en';
}

/** Region of a tag, filling in the likely region (en gives US, th gives TH). */
export function regionOf(tag: string): string | undefined {
  try {
    return new Intl.Locale(tag).maximize().region;
  } catch {
    return undefined;
  }
}

/** Currency from the first valid device language's region, else the resolved language default. */
export function resolveCurrency(
  setting: CurrencySetting,
  deviceLanguages: readonly string[],
  language: LangCode,
): CurrencyCode {
  if (setting !== 'auto') return setting;
  // The first valid tag decides; invalid tags are skipped.
  for (const tag of deviceLanguages) {
    if (baseLanguage(tag) === undefined) continue;
    const region = regionOf(tag);
    const currency = region ? REGION_CURRENCY[region] : undefined;
    if (currency) return currency;
    break;
  }
  return LANGUAGE_DEFAULT_CURRENCY[language];
}

/**
 * BCP 47 locale for Intl formatting. Uses the device tag when it belongs to the active
 * language (so en-GB keeps British date order), otherwise the language default.
 */
export function intlLocaleFor(language: LangCode, deviceLanguages: readonly string[]): string {
  for (const tag of deviceLanguages) {
    if (baseLanguage(tag) !== language) continue;
    try {
      const loc = new Intl.Locale(tag);
      if (loc.region) return loc.toString();
    } catch {
      /* skip invalid */
    }
  }
  return LANGUAGE_DEFAULT_LOCALE[language];
}

export interface ResolvedLocale {
  language: LangCode;
  currency: CurrencyCode;
  intlLocale: string;
}

export function resolveLocale(
  languageSetting: LanguageSetting,
  currencySetting: CurrencySetting,
  deviceLanguages: readonly string[],
): ResolvedLocale {
  const language = resolveLanguage(languageSetting, deviceLanguages);
  return {
    language,
    currency: resolveCurrency(currencySetting, deviceLanguages, language),
    intlLocale: intlLocaleFor(language, deviceLanguages),
  };
}
