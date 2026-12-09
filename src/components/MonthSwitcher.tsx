import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { addMonths, currentMonth, formatMonthTH } from '@/lib/dates';
import { strings } from '@/lib/strings';
import { cn } from '@/lib/utils';

const monthNameFmt = new Intl.DateTimeFormat('th-TH', { month: 'short' });
const yearFmt = new Intl.DateTimeFormat('th-TH', { year: 'numeric' });

export function MonthSwitcher({
  month,
  onChange,
}: {
  month: string;
  onChange: (m: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(Number(month.slice(0, 4)));
  const now = currentMonth();
  const isNow = month === now;

  return (
    <div className="flex items-center justify-between gap-1">
      <Button
        variant="ghost"
        size="icon"
        aria-label={strings.month.prev}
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
            aria-label={`${strings.month.pick}: ${formatMonthTH(month)}`}
            className="flex min-h-11 flex-1 flex-col items-center justify-center rounded-lg px-2 hover:bg-accent"
          >
            <span className="text-lg font-bold">{formatMonthTH(month)}</span>
            {isNow && (
              <span className="text-xs text-muted-foreground">{strings.month.thisMonth}</span>
            )}
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-80">
          <div className="mb-2 flex items-center justify-between">
            <Button
              variant="ghost"
              size="icon"
              aria-label={strings.month.prevYear}
              onClick={() => setYear((y) => y - 1)}
            >
              <ChevronLeft />
            </Button>
            <span className="font-semibold">{yearFmt.format(new Date(year, 0, 1))}</span>
            <Button
              variant="ghost"
              size="icon"
              aria-label={strings.month.nextYear}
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
                  {monthNameFmt.format(new Date(year, i, 1))}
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
              {strings.month.thisMonth}
            </Button>
          )}
        </PopoverContent>
      </Popover>
      <Button
        variant="ghost"
        size="icon"
        aria-label={strings.month.next}
        onClick={() => onChange(addMonths(month, 1))}
      >
        <ChevronRight className="size-6" />
      </Button>
    </div>
  );
}
