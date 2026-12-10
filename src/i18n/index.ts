import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from '@/locales/en.json';
import { resolveLanguage, type LangCode } from '@/lib/locale';
import {
  deviceLanguages,
  getLocaleState,
  refreshLocale,
  updateSettings,
  type LocaleSettings,
  type LocaleState,
} from '@/lib/settings';

type Bundle = typeof en;

// Non-English bundles are split into their own chunks and loaded on demand.
// They are still part of the PWA precache, so switching works offline.
const loaders = import.meta.glob<{ default: Bundle }>(['../locales/*.json', '!../locales/en.json']);

export async function loadLanguage(lang: LangCode): Promise<void> {
  if (lang === 'en' || i18n.hasResourceBundle(lang, 'translation')) return;
  const load = loaders[`../locales/${lang}.json`];
  if (!load) return;
  const mod = await load();
  i18n.addResourceBundle(lang, 'translation', mod.default, true, true);
}

function applyDocument(state: LocaleState): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = state.intlLocale;
  document.title = i18n.t('app.title');
}

export async function initI18n(): Promise<typeof i18n> {
  const state = getLocaleState();
  if (!i18n.isInitialized) {
    await i18n.use(initReactI18next).init({
      resources: { en: { translation: en } },
      lng: 'en',
      fallbackLng: 'en',
      interpolation: { escapeValue: false },
      returnNull: false,
    });
  }
  await loadLanguage(state.language);
  await i18n.changeLanguage(state.language);
  applyDocument(state);
  if (typeof window !== 'undefined') {
    window.addEventListener('languagechange', () => {
      void applyLocale(refreshLocale());
    });
  }
  return i18n;
}

async function applyLocale(state: LocaleState): Promise<void> {
  await loadLanguage(state.language);
  if (i18n.language !== state.language) await i18n.changeLanguage(state.language);
  applyDocument(state);
}

/** Change language or currency. The language bundle is loaded before anything switches. */
export async function changeLocaleSettings(patch: Partial<LocaleSettings>): Promise<void> {
  if (patch.language) {
    await loadLanguage(resolveLanguage(patch.language, deviceLanguages()));
  }
  await applyLocale(updateSettings(patch));
}

export { i18n };
