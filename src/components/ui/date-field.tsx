import { lazy, Suspense, useState, type ReactNode } from 'react';
import { CalendarDays } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useIsDesktop } from '@/hooks/useIsDesktop';
import { formatDay } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { Input } from './input';
import { Popover, PopoverContent, PopoverTrigger } from './popover';

// Loaded only on desktop, the first time a date field opens.
const Calendar = lazy(() => import('./calendar'));

/** The custom calendar in a popover. Rendered in place, so it works inside sheets. */
export function CalendarPopover({
  value,
  onChange,
  min,
  max,
  label,
  trigger,
}: {
  value: string;
  onChange: (iso: string) => void;
  min?: string;
  max?: string;
  label: string;
  trigger: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent
        portal={false}
        align="start"
        aria-label={label}
        className="z-[60] w-[340px] p-3"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        {open && (
          <Suspense fallback={<div className="h-[360px]" />}>
            <Calendar
              value={value || undefined}
              min={min}
              max={max}
              onSelect={(iso) => {
                onChange(iso);
                setOpen(false);
              }}
            />
          </Suspense>
        )}
      </PopoverContent>
    </Popover>
  );
}

/**
 * A date field. Mobile: the native date input, unchanged. Desktop (768 px and wider): a button
 * that shows the date in the locale's format and opens the custom calendar.
 */
export function DateField({
  id,
  value,
  onChange,
  min,
  max,
  invalid,
  describedBy,
  labelledBy,
  label,
  placeholder,
  className,
}: {
  id: string;
  value: string;
  onChange: (iso: string) => void;
  min?: string;
  max?: string;
  invalid?: boolean;
  describedBy?: string;
  /** id of the visible label; the desktop button is named by it and by the date it shows */
  labelledBy?: string;
  /** accessible name of the calendar popover */
  label: string;
  placeholder?: string;
  className?: string;
}) {
  const { t } = useTranslation();
  const desktop = useIsDesktop();
  if (!desktop) {
    return (
      <Input
        id={id}
        type="date"
        value={value}
        min={min}
        max={max}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        onChange={(e) => onChange(e.target.value)}
        className={cn('max-w-full min-w-0', className)}
      />
    );
  }
  return (
    <CalendarPopover
      value={value}
      onChange={onChange}
      min={min}
      max={max}
      label={label}
      trigger={
        <button
          id={id}
          type="button"
          aria-invalid={invalid}
          aria-describedby={describedBy}
          aria-labelledby={labelledBy ? `${labelledBy} ${id}-value` : undefined}
          className={cn(
            'flex h-11 w-full min-w-0 items-center gap-2 rounded-lg border border-input bg-transparent px-3 text-left text-base focus-visible:outline-2 focus-visible:outline-ring aria-invalid:border-destructive',
            !value && 'text-muted-foreground',
            className,
          )}
        >
          <CalendarDays className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <span id={`${id}-value`} className="truncate">
            {value ? formatDay(value) : (placeholder ?? t('common.pickDate'))}
          </span>
        </button>
      }
    />
  );
}
