/**
 * Language and currency settings. Persisted in localStorage and read synchronously at boot
 * so the first paint already uses the right language. Small external store for React.
 */
import {
  isCurrencyCode,
  isLangCode,
  resolveLocale,
  type CurrencySetting,
  type LanguageSetting,
  type ResolvedLocale,
} from './locale';

export const LANGUAGE_KEY = 'language';
export const CURRENCY_KEY = 'currency';

export interface LocaleSettings {
  language: LanguageSetting;
  currency: CurrencySetting;
}

export interface LocaleState extends ResolvedLocale {
  settings: LocaleSettings;
}

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage unavailable: keep the in-memory value */
  }
}

export function deviceLanguages(): readonly string[] {
  if (typeof navigator === 'undefined') return [];
  if (navigator.languages && navigator.languages.length > 0) return navigator.languages;
  return navigator.language ? [navigator.language] : [];
}

export function readSettings(): LocaleSettings {
  const lang = readStorage(LANGUAGE_KEY);
  const cur = readStorage(CURRENCY_KEY);
  return {
    language: isLangCode(lang) ? lang : 'auto',
    currency: isCurrencyCode(cur) ? cur : 'auto',
  };
}

function compute(settings: LocaleSettings): LocaleState {
  return {
    settings,
    ...resolveLocale(settings.language, settings.currency, deviceLanguages()),
  };
}

let state: LocaleState = compute(readSettings());
const listeners = new Set<() => void>();

export function getLocaleState(): LocaleState {
  return state;
}

export function subscribeLocale(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** Write settings and notify subscribers. Pass only the fields to change. */
export function updateSettings(patch: Partial<LocaleSettings>): LocaleState {
  const next = { ...state.settings, ...patch };
  if (patch.language !== undefined) writeStorage(LANGUAGE_KEY, next.language);
  if (patch.currency !== undefined) writeStorage(CURRENCY_KEY, next.currency);
  state = compute(next);
  listeners.forEach((l) => l());
  return state;
}

/** Re-read storage and device languages (used when the device language changes). */
export function refreshLocale(): LocaleState {
  state = compute(readSettings());
  listeners.forEach((l) => l());
  return state;
}

/** Resolve without committing, to show what 'auto' would give. */
export function previewLocale(settings: LocaleSettings): ResolvedLocale {
  return resolveLocale(settings.language, settings.currency, deviceLanguages());
}

/** Set the currency explicitly only when none is stored (used by the v2 migration). */
export function ensureCurrencySet(currency: string): void {
  if (!isCurrencyCode(readStorage(CURRENCY_KEY)) && isCurrencyCode(currency)) {
    updateSettings({ currency });
  }
}
