import type { Transaction } from '@/db/types';

export interface TitleSuggestion {
  title: string;
  /** the category last used with this title */
  categoryId: string;
}

const norm = (s: string) => s.trim().toLocaleLowerCase();

/**
 * Previously used titles that contain the typed text, most recently used first, each with
 * the category it was last used with. Nothing is suggested before something is typed.
 */
export function titleSuggestions(txs: Transaction[], query: string, limit = 5): TitleSuggestion[] {
  const q = norm(query);
  if (!q) return [];
  const sorted = [...txs].sort(
    (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
  );
  const seen = new Set<string>();
  const out: TitleSuggestion[] = [];
  for (const t of sorted) {
    const title = t.title?.trim();
    if (!title) continue;
    const key = norm(title);
    if (seen.has(key)) continue;
    seen.add(key);
    if (!key.includes(q) || key === q) continue;
    out.push({ title, categoryId: t.categoryId });
    if (out.length >= limit) break;
  }
  return out;
}
