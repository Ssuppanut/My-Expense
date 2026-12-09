import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLocale } from '@/hooks/useLocale';
import {
  clampDate,
  firstDayOfWeek,
  isDayDisabled,
  monthGrid,
  moveByKey,
  weekdayLabels,
} from '@/lib/calendar';
import {
  addMonths,
  clampedDate,
  formatDay,
  formatMonth,
  formatMonthName,
  formatYear,
  todayISO,
} from '@/lib/dates';
import { cn } from '@/lib/utils';
import { Button } from './button';

/**
 * Month calendar for the desktop date picker. Weekdays and the first day of the week follow the
 * active locale; Thai shows Buddhist Era years through Intl. Keyboard: arrows move by day and
 * week, PageUp and PageDown by month, Home and End to the week edges, Enter selects.
 */
export default function Calendar({
  value,
  onSelect,
  min,
  max,
}: {
  value?: string;
  onSelect: (iso: string) => void;
  min?: string;
  max?: string;
}) {
  const { t } = useTranslation();
  const { intlLocale } = useLocale();
  const today = todayISO();
  const firstDay = useMemo(() => firstDayOfWeek(intlLocale), [intlLocale]);
  const labels = useMemo(() => weekdayLabels(intlLocale, firstDay), [intlLocale, firstDay]);
  const [focused, setFocused] = useState(() => clampDate(value || today, min, max));
  const [view, setView] = useState<'days' | 'months'>('days');
  const [year, setYear] = useState(() => Number(focused.slice(0, 4)));
  const month = focused.slice(0, 7);
  const weeks = useMemo(() => monthGrid(month, firstDay), [month, firstDay]);
  const grid = useRef<HTMLDivElement>(null);
  // Focus the selected (or today's) day when the calendar opens.
  const moved = useRef(true);

  // Keep DOM focus on the focused day after keyboard moves (not on first open).
  useEffect(() => {
    if (!moved.current) return;
    grid.current?.querySelector<HTMLButtonElement>(`[data-date="${focused}"]`)?.focus();
  }, [focused, view]);

  const goMonth = (n: number) => {
    moved.current = false;
    setFocused((f) => clampDate(`${addMonths(f.slice(0, 7), n)}-01`, min, max));
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const next = moveByKey(focused, e.key, firstDay);
    if (!next) return;
    e.preventDefault();
    moved.current = true;
    setFocused(next);
  };

  if (view === 'months') {
    return (
      <div className="space-y-2" data-testid="calendar">
        <div className="flex items-center justify-between">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t('month.prevYear')}
            onClick={() => setYear((y) => y - 1)}
          >
            <ChevronLeft className="size-5" />
          </Button>
          <span className="text-base font-semibold" aria-live="polite">
            {formatYear(year)}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t('month.nextYear')}
            onClick={() => setYear((y) => y + 1)}
          >
            <ChevronRight className="size-5" />
          </Button>
        </div>
        <div className="grid grid-cols-4 gap-1">
          {Array.from({ length: 12 }, (_, i) => {
            const m = `${year}-${String(i + 1).padStart(2, '0')}`;
            const outside = (!!min && `${m}-31` < min) || (!!max && `${m}-01` > max);
            return (
              <button
                key={m}
                type="button"
                disabled={outside}
                aria-current={m === month ? 'date' : undefined}
                onClick={() => {
                  moved.current = true;
                  setFocused(clampDate(clampedDate(m, Number(focused.slice(8, 10))), min, max));
                  setView('days');
                }}
                className={cn(
                  'h-12 rounded-lg text-base disabled:opacity-40',
                  m === month ? 'bg-primary text-primary-foreground' : 'hover:bg-accent',
                )}
              >
                {formatMonthName(m)}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2" data-testid="calendar">
      <div className="flex items-center justify-between gap-1">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={t('month.prev')}
          onClick={() => goMonth(-1)}
        >
          <ChevronLeft className="size-5" />
        </Button>
        <button
          type="button"
          onClick={() => {
            setYear(Number(month.slice(0, 4)));
            setView('months');
          }}
          aria-label={`${formatMonth(month)}, ${t('calendar.chooseMonthYear')}`}
          className="min-h-11 flex-1 rounded-lg px-2 text-base font-semibold hover:bg-accent"
        >
          <span aria-live="polite">{formatMonth(month)}</span>
        </button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={t('month.next')}
          onClick={() => goMonth(1)}
        >
          <ChevronRight className="size-5" />
        </Button>
      </div>

      <div
        ref={grid}
        role="grid"
        aria-label={formatMonth(month)}
        onKeyDown={onKeyDown}
        className="space-y-0.5"
      >
        <div role="row" className="grid grid-cols-7">
          {labels.map((l) => (
            <span
              key={l.long}
              role="columnheader"
              aria-label={l.long}
              className="flex h-8 items-center justify-center text-xs font-medium text-muted-foreground"
            >
              {l.short}
            </span>
          ))}
        </div>
        {weeks.map((week) => (
          <div key={week[0]} role="row" className="grid grid-cols-7">
            {week.map((iso) => {
              const inMonth = iso.slice(0, 7) === month;
              const disabled = isDayDisabled(iso, min, max);
              const selected = iso === value;
              const isToday = iso === today;
              return (
                <span
                  key={iso}
                  role="gridcell"
                  aria-selected={selected}
                  className="flex justify-center"
                >
                  <button
                    type="button"
                    data-date={iso}
                    tabIndex={iso === focused ? 0 : -1}
                    disabled={disabled}
                    aria-label={formatDay(iso)}
                    aria-current={isToday ? 'date' : undefined}
                    onClick={() => onSelect(iso)}
                    onFocus={() => setFocused(iso)}
                    className={cn(
                      'relative flex size-11 items-center justify-center rounded-full text-base tabular disabled:cursor-not-allowed disabled:opacity-35',
                      !inMonth && 'text-muted-foreground',
                      selected
                        ? 'bg-primary font-semibold text-primary-foreground'
                        : 'hover:bg-accent',
                      isToday && !selected && 'font-bold text-foreground',
                    )}
                  >
                    {Number(iso.slice(8, 10))}
                    {isToday && (
                      <span
                        aria-hidden
                        className={cn(
                          'absolute bottom-1 size-1 rounded-full',
                          selected ? 'bg-primary-foreground' : 'bg-primary',
                        )}
                      />
                    )}
                  </button>
                </span>
              );
            })}
          </div>
        ))}
      </div>

      <Button
        type="button"
        variant="outline"
        className="w-full"
        disabled={isDayDisabled(today, min, max)}
        onClick={() => onSelect(today)}
      >
        {t('common.today')}
      </Button>
    </div>
  );
}
