import { Link } from 'react-router';
import { ChevronRight, Database, Monitor, Moon, Palette, Sun, Tags } from 'lucide-react';
import { PageHeader } from '@/components/settings/PageHeader';
import { Card } from '@/components/ui/card';
import { useTheme, type ThemePref } from '@/hooks/useTheme';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { CurrencyRow, LanguageRow } from '@/components/settings/LocalePickers';

const THEMES: { value: ThemePref; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'settings.light', icon: Sun },
  { value: 'dark', label: 'settings.dark', icon: Moon },
  { value: 'system', label: 'settings.system', icon: Monitor },
];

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

/** Theme as a row with a compact segmented control. */
function ThemeRow() {
  const { t } = useTranslation();
  const { theme, setTheme } = useTheme();
  return (
    <div className="flex min-h-16 flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
      <Palette className="size-5 text-muted-foreground" aria-hidden />
      <span id="theme-label" className="min-w-0 flex-1 font-medium">
        {t('settings.theme')}
      </span>
      <div
        role="radiogroup"
        aria-labelledby="theme-label"
        className="flex shrink-0 gap-0.5 rounded-lg bg-secondary p-0.5"
      >
        {THEMES.map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={theme === value}
            onClick={() => setTheme(value)}
            className={cn(
              'inline-flex min-h-10 items-center gap-1.5 rounded-md px-2.5 text-sm whitespace-nowrap',
              theme === value
                ? 'bg-primary font-semibold text-primary-foreground'
                : 'text-secondary-foreground hover:bg-accent',
            )}
          >
            <Icon className="size-4" aria-hidden />
            {t(label)}
          </button>
        ))}
      </div>
    </div>
  );
}

export function SettingsPage() {
  const { t } = useTranslation();

  return (
    <div className="space-y-4">
      <PageHeader title={t('settings.title')} />

      <Card className="space-y-1 p-0 py-1">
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
    </div>
  );
}
