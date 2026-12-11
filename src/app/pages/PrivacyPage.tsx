import { Link } from 'react-router';
import { ChevronLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatDay } from '@/lib/dates';

export const PRIVACY_UPDATED = '2026-12-12';
export const CONTACT_URL = 'https://github.com/Ssuppanut/My-Expense/issues';

const SECTIONS = ['data', 'drive', 'google', 'sharing', 'control'] as const;

/**
 * Public privacy policy at /privacy. It lives outside the app layout so anyone can open it
 * directly (including Google's reviewers) without the welcome screen or the tab bar.
 */
export function PrivacyPage() {
  const { t } = useTranslation();
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-6 pb-16">
      <Link
        to="/"
        className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-medium hover:bg-accent"
      >
        <ChevronLeft className="size-5" aria-hidden />
        {t('common.goHome')}
      </Link>
      <h1 className="mt-2 text-2xl font-bold">{t('privacy.title')}</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {t('privacy.updated', { date: formatDay(PRIVACY_UPDATED) })}
      </p>
      <p className="mt-4">{t('privacy.intro')}</p>
      {SECTIONS.map((s) => (
        <section key={s} aria-labelledby={`privacy-${s}`} className="mt-6">
          <h2 id={`privacy-${s}`} className="text-lg font-semibold">
            {t(`privacy.${s}Title`)}
          </h2>
          <p className="mt-1">{t(`privacy.${s}Body`)}</p>
        </section>
      ))}
      <section aria-labelledby="privacy-contact" className="mt-6">
        <h2 id="privacy-contact" className="text-lg font-semibold">
          {t('privacy.contactTitle')}
        </h2>
        <p className="mt-1">{t('privacy.contactBody')}</p>
        <p className="mt-2">
          <a
            href={CONTACT_URL}
            target="_blank"
            rel="noreferrer"
            className="font-medium underline underline-offset-4"
          >
            {t('privacy.contactLink')}
          </a>
        </p>
      </section>
    </main>
  );
}
