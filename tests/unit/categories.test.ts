import { describe, expect, it } from 'vitest';
import { categoryLookupKeys, displayName, nameToStore } from '@/lib/categories';
import { i18n, loadLanguage } from '@/i18n';
import type { Category } from '@/db/types';

const base: Category = {
  id: 'c1',
  icon: 'utensils',
  color: '#000000',
  order: 0,
  archived: false,
  createdAt: '2026-01-01T00:00:00.000Z',
};
const t = (k: string) => i18n.t(k);

describe('category display name', () => {
  it('uses the localized default name when no name is stored', async () => {
    await loadLanguage('ja');
    expect(displayName({ ...base, systemKey: 'food' }, t)).toBe('Food');
    expect(displayName({ ...base, systemKey: 'food' }, i18n.getFixedT('ja'))).toBe('食費');
  });

  it('lets a stored name win over the system key', () => {
    expect(displayName({ ...base, systemKey: 'food', name: 'Eats' }, t)).toBe('Eats');
    expect(displayName({ ...base, name: 'Coffee' }, t)).toBe('Coffee');
  });

  it('keeps a default following the language unless the user typed something new', () => {
    const food: Category = { ...base, systemKey: 'food' };
    expect(nameToStore(food, 'Food', t)).toBeUndefined();
    expect(nameToStore(food, '  ', t)).toBeUndefined();
    expect(nameToStore(food, 'Eats', t)).toBe('Eats');
    expect(nameToStore(undefined, ' Pets ', t)).toBe('Pets');
  });

  it('matches CSV names by display name, English default and system key', () => {
    expect(categoryLookupKeys({ ...base, systemKey: 'home' })).toEqual(['home']);
    expect(categoryLookupKeys({ ...base, systemKey: 'bills', name: 'Rechnungen' })).toEqual([
      'rechnungen',
      'bills and services',
      'bills',
    ]);
  });
});
