import { describe, expect, it } from 'vitest';
import { resolveLocale, intlLocaleFor, resolveLanguage, resolveCurrency } from '@/lib/locale';

const auto = (langs: string[]) => {
  const r = resolveLocale('auto', 'auto', langs);
  return [r.language, r.currency];
};

describe('locale resolver', () => {
  it.each([
    [['th-TH'], ['th', 'THB']],
    [['de-AT'], ['de', 'EUR']],
    [['pt-PT'], ['pt', 'EUR']],
    [
      ['en-GB', 'th'],
      ['en', 'GBP'],
    ],
    [
      ['vi-VN', 'en-GB'],
      ['en', 'VND'],
    ],
    [['en-NZ'], ['en', 'USD']],
    [['zh-TW'], ['zh', 'TWD']],
    [['fr-CA'], ['fr', 'CAD']],
    [['xx'], ['en', 'USD']],
    [[], ['en', 'USD']],
    [['th'], ['th', 'THB']],
    [['en'], ['en', 'USD']],
    [['pt'], ['pt', 'BRL']],
    [['zh-HK'], ['zh', 'HKD']],
    [['ja'], ['ja', 'JPY']],
  ])('%j gives %j', (langs, expected) => {
    expect(auto(langs)).toEqual(expected);
  });

  it('does not throw on invalid tags', () => {
    expect(() => resolveLocale('auto', 'auto', ['en_US!!', '', '--'])).not.toThrow();
    expect(auto(['en_US!!', 'ko-KR'])).toEqual(['ko', 'KRW']);
  });

  it('explicit settings win', () => {
    expect(resolveLanguage('ja', ['th-TH'])).toBe('ja');
    expect(resolveCurrency('CHF', ['th-TH'], 'th')).toBe('CHF');
  });

  it('picks an Intl locale for formatting', () => {
    expect(intlLocaleFor('en', ['en-GB'])).toBe('en-GB');
    expect(intlLocaleFor('en', ['th-TH'])).toBe('en-US');
    expect(intlLocaleFor('es', [])).toBe('es-419');
    expect(intlLocaleFor('th', ['th'])).toBe('th-TH');
  });
});
