import { i18n } from '@/i18n';
import type { Category, SystemKey } from '@/db/types';

export const SYSTEM_KEYS: readonly SystemKey[] = [
  'food',
  'transport',
  'home',
  'shopping',
  'bills',
  'health',
  'entertainment',
  'other',
];

export function isSystemKey(v: unknown): v is SystemKey {
  return typeof v === 'string' && (SYSTEM_KEYS as readonly string[]).includes(v);
}

/** A category with its display name resolved for the active language. */
export type NamedCategory = Category & { name: string };

type Translate = (key: string) => string;

/** The user's own name wins; otherwise the localized default name; otherwise a placeholder. */
export function displayName(c: Category, t: Translate): string {
  if (c.name) return c.name;
  if (c.systemKey) return t(`categories.${c.systemKey}`);
  return '?';
}

export function withDisplayNames(cats: Category[], t: Translate): NamedCategory[] {
  return cats.map((c) => ({ ...c, name: displayName(c, t) }));
}

/**
 * Name to store when a category is saved from the form. Keeping the localized default
 * (or clearing the field) leaves `name` unset so the category keeps following the language.
 */
export function nameToStore(
  c: Category | undefined,
  typed: string,
  t: Translate,
): string | undefined {
  const v = typed.trim();
  if (c?.systemKey && (v === '' || v === t(`categories.${c.systemKey}`))) return undefined;
  return v;
}

/** Display name in the active language, for code outside React (CSV, toasts). */
export function categoryLabel(c: Category): string {
  return displayName(c, (k) => i18n.t(k));
}

function normalizeKey(name: string): string {
  return name.trim().toLocaleLowerCase();
}

/**
 * Names a category answers to on CSV import, normalized: the displayed name, the English
 * default name and the system key. Matching is case-insensitive.
 */
export function categoryLookupKeys(c: Category): string[] {
  const keys = [categoryLabel(c)];
  if (c.systemKey) {
    keys.push(i18n.getFixedT('en')(`categories.${c.systemKey}`), c.systemKey);
  }
  return [...new Set(keys.map(normalizeKey))];
}
