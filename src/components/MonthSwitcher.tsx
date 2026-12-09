import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { addMonths, currentMonth, formatMonth, formatMonthName, formatYear } from '@/lib/dates';
import { useLocale } from '@/hooks/useLocale';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

export function MonthSwitcher({
  month,
  onChange,
}: {
  month: string;
  onChange: (m: string) => void;
}) {
  const { t } = useTranslation();
  useLocale();
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(Number(month.slice(0, 4)));
  const now = currentMonth();
  const isNow = month === now;

  return (
    <div className="flex items-center justify-between gap-1">
      <Button
        variant="ghost"
        size="icon"
        aria-label={t('month.prev')}
        onClick={() => onChange(addMonths(month, -1))}
      >
        <ChevronLeft className="size-6" />
      </Button>
      <Popover
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (o) setYear(Number(month.slice(0, 4)));
        }}
      >
        <PopoverTrigger asChild>
          <button
            type="button"
            className="flex min-h-11 flex-1 flex-col items-center justify-center rounded-lg px-2 hover:bg-accent"
          >
            <span className="sr-only">{t('month.pick')}: </span>
            <span className="text-lg font-bold">{formatMonth(month)}</span>
            {isNow && <span className="text-xs text-muted-foreground">{t('month.thisMonth')}</span>}
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-80">
          <div className="mb-2 flex items-center justify-between">
            <Button
              variant="ghost"
              size="icon"
              aria-label={t('month.prevYear')}
              onClick={() => setYear((y) => y - 1)}
            >
              <ChevronLeft />
            </Button>
            <span className="font-semibold">{formatYear(year)}</span>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t('month.nextYear')}
              onClick={() => setYear((y) => y + 1)}
            >
              <ChevronRight />
            </Button>
          </div>
          <div className="grid grid-cols-4 gap-1">
            {Array.from({ length: 12 }, (_, i) => {
              const m = `${year}-${String(i + 1).padStart(2, '0')}`;
              return (
                <button
                  key={m}
                  type="button"
                  aria-current={m === month ? 'date' : undefined}
                  onClick={() => {
                    onChange(m);
                    setOpen(false);
                  }}
                  className={cn(
                    'h-11 rounded-lg text-sm',
                    m === month ? 'bg-primary text-primary-foreground' : 'hover:bg-accent',
                    m === now && m !== month && 'font-bold underline',
                  )}
                >
                  {formatMonthName(`${year}-${String(i + 1).padStart(2, '0')}`)}
                </button>
              );
            })}
          </div>
          {!isNow && (
            <Button
              variant="outline"
              className="mt-2 w-full"
              onClick={() => {
                onChange(now);
                setOpen(false);
              }}
            >
              {t('month.thisMonth')}
            </Button>
          )}
        </PopoverContent>
      </Popover>
      <Button
        variant="ghost"
        size="icon"
        aria-label={t('month.next')}
        onClick={() => onChange(addMonths(month, 1))}
      >
        <ChevronRight className="size-6" />
      </Button>
    </div>
  );
}
