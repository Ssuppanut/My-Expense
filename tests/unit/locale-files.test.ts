import { describe, expect, it } from 'vitest';
import { LANGUAGES } from '@/lib/locale';

type Tree = { [k: string]: string | string[] | Tree };
const files = import.meta.glob<Tree>('../../src/locales/*.json', {
  eager: true,
  import: 'default',
});
const codeOf = (path: string) => path.replace(/^.*\/(\w+)\.json$/, '$1');
const bundles = new Map(Object.entries(files).map(([p, tree]) => [codeOf(p), tree]));
const load = (code: string) => bundles.get(code)!;

/** Flatten to dotted keys. Plural suffixes are folded into the base key. */
function flatten(tree: Tree, prefix = ''): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const [k, v] of Object.entries(tree)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'string' || Array.isArray(v)) {
      const base = key.replace(/_(zero|one|two|few|many|other)$/, '');
      const values = Array.isArray(v) ? v : [v];
      out.set(base, [...(out.get(base) ?? []), ...values]);
    } else {
      for (const [k2, v2] of flatten(v, key)) out.set(k2, v2);
    }
  }
  return out;
}

const placeholders = (values: string[]) =>
  [...new Set(values.flatMap((v) => [...v.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1])))]
    .sort()
    .join(',');

const en = flatten(load('en'));

describe('locale files', () => {
  it('has exactly one file per supported language', () => {
    expect([...bundles.keys()].sort()).toEqual([...LANGUAGES].sort());
  });

  for (const lang of LANGUAGES) {
    describe(lang, () => {
      const tree = flatten(load(lang));

      it('has every key from en with the same placeholders', () => {
        const missing: string[] = [];
        const mismatched: string[] = [];
        for (const [key, values] of en) {
          const mine = tree.get(key);
          if (!mine) missing.push(key);
          else if (placeholders(mine) !== placeholders(values)) mismatched.push(key);
        }
        expect(missing).toEqual([]);
        expect(mismatched).toEqual([]);
      });

      it('has no keys that en lacks', () => {
        expect([...tree.keys()].filter((k) => !en.has(k))).toEqual([]);
      });

      it('has no empty values and no em dash', () => {
        for (const [key, values] of tree) {
          for (const v of values) {
            expect(v.trim(), key).not.toBe('');
            expect(v.includes(String.fromCharCode(0x2014)), key).toBe(false);
          }
        }
      });
    });
  }
});

describe('source code keys', () => {
  const sources = import.meta.glob<string>('../../src/**/*.{ts,tsx}', {
    eager: true,
    query: '?raw',
    import: 'default',
  });
  it('every literal t() key exists in en', () => {
    const missing: string[] = [];
    for (const [path, code] of Object.entries(sources)) {
      for (const m of code.matchAll(/\bt\(\s*'([a-zA-Z]+\.[\w.]+)'/g)) {
        if (!en.has(m[1]!)) missing.push(`${path}: ${m[1]}`);
      }
    }
    expect(missing).toEqual([]);
  });
});
