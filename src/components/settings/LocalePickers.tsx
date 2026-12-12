import { useState, type ReactNode } from 'react';
import { Check, ChevronRight, Coins, Globe, Monitor, Moon, Palette, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Drawer, DrawerContent, DrawerTitle } from '@/components/ui/drawer';
import { useLocale } from '@/hooks/useLocale';
import { useTheme, type ThemePref } from '@/hooks/useTheme';
import { changeLocaleSettings } from '@/i18n';
import {
  CURRENCIES,
  LANGUAGE_NAMES,
  LANGUAGES,
  type CurrencyCode,
  type CurrencySetting,
  type LanguageSetting,
} from '@/lib/locale';
import { previewLocale } from '@/lib/settings';
import { cn } from '@/lib/utils';

export function currencyName(code: CurrencyCode, locale: string): string {
  try {
    return new Intl.DisplayNames(locale, { type: 'currency' }).of(code) ?? code;
  } catch {
    return code;
  }
}

export function currencySymbol(code: CurrencyCode, locale: string): string {
  try {
    const parts = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: code,
      currencyDisplay: 'narrowSymbol',
    }).formatToParts(0);
    return parts.find((p) => p.type === 'currency')?.value ?? code;
  } catch {
    return code;
  }
}

interface Option<V extends string> {
  value: V;
  label: ReactNode;
  secondary?: ReactNode;
  lang?: string;
}

function OptionSheet<V extends string>({
  open,
  onOpenChange,
  title,
  options,
  value,
  onPick,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  options: Option<V>[];
  value: V;
  onPick: (v: V) => void;
}) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent aria-describedby={undefined}>
        <div className="px-4 pt-3 pb-2">
          <DrawerTitle>{title}</DrawerTitle>
        </div>
        <div role="radiogroup" aria-label={title} className="overflow-y-auto px-2 pb-4">
          {options.map((o) => {
            const selected = o.value === value;
            return (
              <button
                key={o.value}
                type="button"
                role="radio"
                aria-checked={selected}
                lang={o.lang}
                onClick={() => onPick(o.value)}
                className={cn(
                  'flex min-h-14 w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-accent',
                  selected && 'bg-secondary font-semibold',
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{o.label}</span>
                  {o.secondary && (
                    <span className="block truncate text-sm font-normal text-muted-foreground">
                      {o.secondary}
                    </span>
                  )}
                </span>
                {selected && <Check className="size-5 shrink-0" aria-hidden />}
              </button>
            );
          })}
        </div>
      </DrawerContent>
    </Drawer>
  );
}

function Row({
  icon,
  label,
  secondary,
  value,
  onClick,
  id,
}: {
  icon: ReactNode;
  label: ReactNode;
  secondary?: ReactNode;
  value: ReactNode;
  onClick: () => void;
  id: string;
}) {
  return (
    <button
      type="button"
      id={id}
      onClick={onClick}
      className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left hover:bg-accent"
    >
      {icon}
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{label}</span>
        {secondary && <span className="block text-sm text-muted-foreground">{secondary}</span>}
      </span>
      <span className="max-w-[45%] truncate text-sm text-muted-foreground">{value}</span>
      <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
    </button>
  );
}

/** `showActive`: show the language in use instead of "Auto" (the welcome screen). */
export function LanguageRow({ showActive = false }: { showActive?: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const setting = locale.settings.language;
  const autoLang = previewLocale({ ...locale.settings, language: 'auto' }).language;

  const options: Option<LanguageSetting>[] = [
    {
      value: 'auto',
      label: t('settings.auto'),
      secondary: t('settings.autoResolves', { value: LANGUAGE_NAMES[autoLang] }),
    },
    ...LANGUAGES.map((l) => ({ value: l, label: LANGUAGE_NAMES[l], lang: l })),
  ];

  return (
    <>
      <Row
        id="language-row"
        icon={<Globe className="size-5 text-muted-foreground" aria-hidden />}
        label={t('settings.language')}
        secondary={
          locale.language === 'en' ? undefined : (
            <span lang="en">{t('settings.languageEnglish', { lng: 'en' })}</span>
          )
        }
        value={
          showActive
            ? LANGUAGE_NAMES[locale.language]
            : setting === 'auto'
              ? t('settings.auto')
              : LANGUAGE_NAMES[setting]
        }
        onClick={() => setOpen(true)}
      />
      <OptionSheet
        open={open}
        onOpenChange={setOpen}
        title={t('settings.pickLanguage')}
        options={options}
        value={setting}
        onPick={(v) => {
          setOpen(false);
          void changeLocaleSettings({ language: v });
        }}
      />
    </>
  );
}

export function CurrencyRow({ showActive = false }: { showActive?: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const setting = locale.settings.currency;
  const autoCur = previewLocale({ ...locale.settings, currency: 'auto' }).currency;
  const describe = (c: CurrencyCode) =>
    `${currencyName(c, locale.intlLocale)} (${currencySymbol(c, locale.intlLocale)})`;

  const options: Option<CurrencySetting>[] = [
    {
      value: 'auto',
      label: t('settings.auto'),
      secondary: t('settings.autoResolves', { value: `${autoCur} · ${describe(autoCur)}` }),
    },
    ...CURRENCIES.map((c) => ({ value: c, label: c, secondary: describe(c) })),
  ];

  return (
    <>
      <Row
        id="currency-row"
        icon={<Coins className="size-5 text-muted-foreground" aria-hidden />}
        label={t('settings.currency')}
        value={
          showActive
            ? `${locale.currency} · ${currencySymbol(locale.currency, locale.intlLocale)}`
            : setting === 'auto'
              ? `${t('settings.auto')} · ${locale.currency}`
              : setting
        }
        onClick={() => setOpen(true)}
      />
      <OptionSheet
        open={open}
        onOpenChange={setOpen}
        title={t('settings.pickCurrency')}
        options={options}
        value={setting}
        onPick={(v) => {
          setOpen(false);
          void changeLocaleSettings({ currency: v });
        }}
      />
    </>
  );
}

const THEMES: { value: ThemePref; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'settings.light', icon: Sun },
  { value: 'dark', label: 'settings.dark', icon: Moon },
  { value: 'system', label: 'settings.system', icon: Monitor },
];

/** Theme: a row that opens the same bottom sheet as language and currency. */
export function ThemeRow() {
  const { t } = useTranslation();
  const { theme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);

  const options: Option<ThemePref>[] = THEMES.map(({ value, label, icon: Icon }) => ({
    value,
    label: (
      <span className="flex items-center gap-3">
        <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
        {t(label)}
      </span>
    ),
  }));
  const current = THEMES.find((x) => x.value === theme) ?? THEMES[2]!;

  return (
    <>
      <Row
        id="theme-row"
        icon={<Palette className="size-5 text-muted-foreground" aria-hidden />}
        label={t('settings.theme')}
        value={t(current.label)}
        onClick={() => setOpen(true)}
      />
      <OptionSheet
        open={open}
        onOpenChange={setOpen}
        title={t('settings.pickTheme')}
        options={options}
        value={theme}
        onPick={(v) => {
          setOpen(false);
          setTheme(v);
        }}
      />
    </>
  );
}
