import { Link } from 'react-router';
import { ChevronRight, Database, Tags } from 'lucide-react';
import { PageHeader } from '@/components/settings/PageHeader';
import { Card } from '@/components/ui/card';
import { useTranslation } from 'react-i18next';
import { CurrencyRow, LanguageRow, ThemeRow } from '@/components/settings/LocalePickers';

const LINKS = [
  {
    to: '/settings/categories',
    label: 'settings.categories',
    desc: 'settings.categoriesDesc',
    icon: Tags,
  },
  {
    to: '/settings/data',
    label: 'settings.data',
    desc: 'settings.dataDesc',
    icon: Database,
  },
];

export function SettingsPage() {
  const { t } = useTranslation();

  return (
    <div className="space-y-4">
      <PageHeader title={t('settings.title')} />

      <Card className="divide-y divide-border overflow-clip p-0">
        <LanguageRow />
        <CurrencyRow />
        <ThemeRow />
        {LINKS.map(({ to, label, desc, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-accent"
          >
            <Icon className="size-5 text-muted-foreground" aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{t(label)}</span>
              <span className="block text-sm text-muted-foreground">{t(desc)}</span>
            </span>
            <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          </Link>
        ))}
      </Card>

      <p className="pt-2 text-center text-sm text-muted-foreground">
        {t('settings.version', { version: __APP_VERSION__ })}
      </p>
      <p className="text-center text-sm">
        <Link to="/privacy" className="text-muted-foreground underline underline-offset-4">
          {t('privacy.link')}
        </Link>
      </p>
    </div>
  );
}
