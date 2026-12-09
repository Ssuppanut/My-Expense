import { Link } from 'react-router';
import { ChevronRight, Database, Monitor, Moon, Repeat, Sun, Tags } from 'lucide-react';
import { PageHeader } from '@/components/settings/PageHeader';
import { Card, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useTheme, type ThemePref } from '@/hooks/useTheme';
import { SAVE_ON_TAP_KEY, useSaveOnCategoryTap } from '@/hooks/useData';
import { setMeta } from '@/db/repo';
import { strings } from '@/lib/strings';
import { cn } from '@/lib/utils';

const THEMES: { value: ThemePref; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: strings.settings.light, icon: Sun },
  { value: 'dark', label: strings.settings.dark, icon: Moon },
  { value: 'system', label: strings.settings.system, icon: Monitor },
];

const LINKS = [
  {
    to: '/settings/categories',
    label: strings.settings.categories,
    desc: strings.settings.categoriesDesc,
    icon: Tags,
  },
  {
    to: '/settings/recurring',
    label: strings.settings.recurring,
    desc: strings.settings.recurringDesc,
    icon: Repeat,
  },
  {
    to: '/settings/data',
    label: strings.settings.data,
    desc: strings.settings.dataDesc,
    icon: Database,
  },
];

export function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const saveOnTap = useSaveOnCategoryTap();

  return (
    <div className="space-y-4">
      <PageHeader title={strings.settings.title} />

      <Card className="space-y-3">
        <CardTitle id="theme-label">{strings.settings.theme}</CardTitle>
        <div role="radiogroup" aria-labelledby="theme-label" className="grid grid-cols-3 gap-2">
          {THEMES.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={theme === value}
              onClick={() => setTheme(value)}
              className={cn(
                'flex min-h-16 flex-col items-center justify-center gap-1 rounded-lg border text-sm',
                theme === value ? 'border-primary bg-secondary font-semibold' : 'hover:bg-accent',
              )}
            >
              <Icon className="size-5" aria-hidden />
              {label}
            </button>
          ))}
        </div>
      </Card>

      <Card className="space-y-3">
        <CardTitle>{strings.settings.quickAdd}</CardTitle>
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1">
            <Label htmlFor="save-on-tap">{strings.settings.saveOnTap}</Label>
            <p className="text-sm text-muted-foreground">{strings.settings.saveOnTapDesc}</p>
          </div>
          <Switch
            id="save-on-tap"
            checked={saveOnTap}
            onCheckedChange={(v) => void setMeta(SAVE_ON_TAP_KEY, v)}
          />
        </div>
      </Card>

      <Card className="p-0">
        <h2 className="sr-only">{strings.settings.manage}</h2>
        <ul className="divide-y">
          {LINKS.map(({ to, label, desc, icon: Icon }) => (
            <li key={to}>
              <Link to={to} className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-accent">
                <Icon className="size-5 text-muted-foreground" aria-hidden />
                <span className="flex-1">
                  <span className="block font-medium">{label}</span>
                  <span className="block text-sm text-muted-foreground">{desc}</span>
                </span>
                <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </Card>

      <p className="pt-2 text-center text-sm text-muted-foreground">
        {strings.settings.version} {__APP_VERSION__}
      </p>
    </div>
  );
}
