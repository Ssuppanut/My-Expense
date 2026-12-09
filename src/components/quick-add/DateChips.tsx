import { useRef } from 'react';
import { CalendarDays } from 'lucide-react';
import { formatDayShort, todayISO, yesterdayISO } from '@/lib/dates';
import { useTranslation } from 'react-i18next';
import { CalendarPopover } from '@/components/ui/date-field';
import { useIsDesktop } from '@/hooks/useIsDesktop';
import { cn } from '@/lib/utils';

const chip =
  'inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-sm transition-colors whitespace-nowrap';

export function DateChips({ value, onChange }: { value: string; onChange: (d: string) => void }) {
  const { t } = useTranslation();
  const desktop = useIsDesktop();
  const inputRef = useRef<HTMLInputElement>(null);
  const today = todayISO();
  const yesterday = yesterdayISO();
  const isOther = value !== today && value !== yesterday;
  const active = 'bg-primary text-primary-foreground';
  const idle = 'bg-secondary hover:bg-accent';

  return (
    <div
      role="group"
      aria-label={t('quickAdd.date')}
      className="flex shrink-0 gap-2 overflow-x-auto"
    >
      <button
        type="button"
        aria-pressed={value === today}
        className={cn(chip, value === today ? active : idle)}
        onClick={() => onChange(today)}
      >
        {t('common.today')}
      </button>
      <button
        type="button"
        aria-pressed={value === yesterday}
        className={cn(chip, value === yesterday ? active : idle)}
        onClick={() => onChange(yesterday)}
      >
        {t('common.yesterday')}
      </button>
      {desktop ? (
        <CalendarPopover
          value={value}
          onChange={onChange}
          max={today}
          label={t('common.pickDate')}
          trigger={
            <button type="button" className={cn(chip, isOther ? active : idle)}>
              <CalendarDays className="size-4" aria-hidden />
              <span>{isOther ? formatDayShort(value) : t('common.pickDate')}</span>
            </button>
          }
        />
      ) : (
        <label className={cn(chip, 'relative cursor-pointer', isOther ? active : idle)}>
          <CalendarDays className="size-4" aria-hidden />
          <span>{isOther ? formatDayShort(value) : t('common.pickDate')}</span>
          <input
            ref={inputRef}
            type="date"
            aria-label={t('common.pickDate')}
            value={value}
            max={today}
            onChange={(e) => e.target.value && onChange(e.target.value)}
            onClick={() => inputRef.current?.showPicker?.()}
            className="absolute inset-0 cursor-pointer opacity-0"
          />
        </label>
      )}
    </div>
  );
}
