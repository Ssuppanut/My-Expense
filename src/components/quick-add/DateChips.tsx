import { useRef } from 'react';
import { CalendarDays } from 'lucide-react';
import { formatDayShort, todayISO, yesterdayISO } from '@/lib/dates';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

const chip =
  'inline-flex h-11 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors whitespace-nowrap';

export function DateChips({ value, onChange }: { value: string; onChange: (d: string) => void }) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const today = todayISO();
  const yesterday = yesterdayISO();
  const isOther = value !== today && value !== yesterday;
  const active = 'border-primary bg-primary text-primary-foreground';

  return (
    <div
      role="group"
      aria-label={t('quickAdd.date')}
      className="flex shrink-0 gap-2 overflow-x-auto"
    >
      <button
        type="button"
        aria-pressed={value === today}
        className={cn(chip, value === today ? active : 'hover:bg-accent')}
        onClick={() => onChange(today)}
      >
        {t('common.today')}
      </button>
      <button
        type="button"
        aria-pressed={value === yesterday}
        className={cn(chip, value === yesterday ? active : 'hover:bg-accent')}
        onClick={() => onChange(yesterday)}
      >
        {t('common.yesterday')}
      </button>
      <label className={cn(chip, 'relative cursor-pointer', isOther ? active : 'hover:bg-accent')}>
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
    </div>
  );
}
