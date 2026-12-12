import { useState } from 'react';
import { useForm, useWatch, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DateField } from '@/components/ui/date-field';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { hundredthsToAmountInput } from '@/components/quick-add/amount-input';
import { db } from '@/db/db';
import {
  countRecordedCharges,
  createRecurringRule,
  fillMissingCharges,
  updateRecurringRule,
  type ChargeScope,
} from '@/db/repo';
import { runSubscriptions } from '@/db/subscriptions';
import type { RecurringCycle, RecurringRule } from '@/db/types';
import { useCategories } from '@/hooks/useData';
import { isValidISODate, todayISO } from '@/lib/dates';
import { MAX_AMOUNT, currencyAffix, decimalSeparator, parseLocalAmount } from '@/lib/money';
import { cn } from '@/lib/utils';

const CYCLES: RecurringCycle[] = ['monthly', 'yearly'];

// Messages are translation keys, translated where they are shown.
const schema = z
  .object({
    title: z.string().max(200),
    amount: z.string().refine((v) => {
      const a = parseLocalAmount(v);
      return a !== null && a > 0 && a <= MAX_AMOUNT;
    }, 'subscriptions.amountInvalid'),
    categoryId: z.string().min(1, 'subscriptions.categoryRequired'),
    cycle: z.enum(['monthly', 'yearly']),
    startDate: z.string().refine(isValidISODate, 'subscriptions.dateInvalid'),
    endDate: z.string().refine((v) => v === '' || isValidISODate(v), 'subscriptions.dateInvalid'),
  })
  .refine((v) => v.endDate === '' || v.endDate >= v.startDate, {
    path: ['endDate'],
    message: 'subscriptions.endBeforeStart',
  });
type FormValues = z.infer<typeof schema>;

function FieldError({ id, message }: { id: string; message?: string }) {
  const { t } = useTranslation();
  if (!message) return null;
  return (
    <p id={id} role="alert" className="text-sm text-destructive">
      {t(message)}
    </p>
  );
}

export function SubscriptionFormSheet({
  open,
  onOpenChange,
  rule,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  rule?: RecurringRule;
}) {
  const { t } = useTranslation();
  const categories = useCategories();
  const active = categories?.filter((c) => !c.archived || c.id === rule?.categoryId) ?? [];
  const today = todayISO();
  const affix = currencyAffix();

  const { register, handleSubmit, control, formState, setValue } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: rule?.title ?? '',
      amount: rule ? hundredthsToAmountInput(rule.amount).replace('.', decimalSeparator()) : '',
      categoryId: rule?.categoryId ?? '',
      cycle: rule?.cycle ?? 'monthly',
      startDate: rule?.startDate ?? today,
      endDate: rule?.endDate ?? '',
    },
  });
  const startDate = useWatch({ control, name: 'startDate' });
  const endDate = useWatch({ control, name: 'endDate' });
  const err = formState.errors;

  // Shown instead of Save when the edit can also change expenses the bill already recorded.
  const [ask, setAsk] = useState<{ total: number; thisMonth: number } | null>(null);

  const changesCharges = (v: FormValues, old: RecurringRule) =>
    v.title.trim() !== old.title ||
    parseLocalAmount(v.amount) !== old.amount ||
    v.categoryId !== old.categoryId ||
    v.startDate.slice(8) !== old.startDate.slice(8) ||
    (v.cycle === 'yearly' && v.startDate.slice(5) !== old.startDate.slice(5));

  const save = async (v: FormValues, charges: ChargeScope) => {
    const input = {
      title: v.title,
      amount: parseLocalAmount(v.amount)!,
      categoryId: v.categoryId,
      cycle: v.cycle,
      startDate: v.startDate,
      endDate: v.endDate || undefined,
    };
    let filled = 0;
    let updated = 0;
    if (rule) {
      updated = await updateRecurringRule(rule.id, input, { charges });
      // Moving the start date earlier records the charges between the new and the old start.
      // Moving it later never deletes recorded charges.
      if (v.startDate < rule.startDate) {
        filled = (await fillMissingCharges(rule.id, { before: rule.startDate })).length;
      }
    } else {
      await createRecurringRule(input);
    }
    onOpenChange(false);
    toast.success(t('subscriptions.saved'));
    if (updated > 0) toast(t('subscriptions.updated', { count: updated }));
    // Record everything already due (from the start date up to today) right away.
    const created = (await runSubscriptions(db)).length + filled;
    if (created > 0) toast(t('subscriptions.generated', { count: created }));
  };

  const onSubmit = handleSubmit(async (v) => {
    if (rule && changesCharges(v, rule)) {
      const counts = await countRecordedCharges(rule.id);
      if (counts.total > 0) {
        setAsk(counts);
        return;
      }
    }
    await save(v, 'none');
  });
  const choose = (charges: ChargeScope) => void handleSubmit((v) => save(v, charges))();

  return (
    <Drawer open={open} onOpenChange={onOpenChange} repositionInputs={false}>
      <DrawerContent
        aria-describedby="sub-form-desc"
        // On phones the sheet only moves up and down: no sideways pan, drag or bounce. Desktop does
        // not clip sideways because the calendar popover opens inside the sheet.
        className="touch-pan-y max-md:overflow-x-hidden"
      >
        <form onSubmit={onSubmit} noValidate className="flex min-h-0 flex-col">
          <div className="px-4 pt-2 pb-1">
            <DrawerTitle>
              {rule ? t('subscriptions.formEdit') : t('subscriptions.formNew')}
            </DrawerTitle>
            <DrawerDescription id="sub-form-desc" className={cn(!rule && 'sr-only')}>
              {rule ? t('subscriptions.formDesc') : t('subscriptions.autoNote')}
            </DrawerDescription>
          </div>

          <div className="min-h-0 touch-pan-y space-y-4 overflow-x-hidden overflow-y-auto overscroll-x-none px-4 py-3">
            <div className="space-y-1.5">
              <Label htmlFor="sub-title">{t('subscriptions.name')}</Label>
              <Input
                id="sub-title"
                placeholder={t('subscriptions.namePlaceholder')}
                maxLength={200}
                autoComplete="off"
                {...register('title')}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="min-w-0 space-y-1.5">
                <Label htmlFor="sub-amount">{t('subscriptions.amount')}</Label>
                <div className="relative">
                  <Input
                    id="sub-amount"
                    inputMode="decimal"
                    autoComplete="off"
                    aria-invalid={!!err.amount}
                    aria-describedby={err.amount ? 'sub-amount-err' : undefined}
                    className={cn('tabular', affix.before ? 'pl-8' : 'pr-8')}
                    {...register('amount')}
                  />
                  <span
                    aria-hidden
                    className={cn(
                      'pointer-events-none absolute top-1/2 -translate-y-1/2 text-muted-foreground',
                      affix.before ? 'left-3' : 'right-3',
                    )}
                  >
                    {affix.symbol}
                  </span>
                </div>
              </div>
              <div className="min-w-0 space-y-1.5">
                <Label htmlFor="sub-cat">{t('subscriptions.category')}</Label>
                <NativeSelect
                  id="sub-cat"
                  aria-invalid={!!err.categoryId}
                  aria-describedby={err.categoryId ? 'sub-cat-err' : undefined}
                  {...register('categoryId')}
                >
                  <option value="" disabled>
                    {t('subscriptions.categoryRequired')}
                  </option>
                  {active.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            </div>
            <FieldError id="sub-amount-err" message={err.amount?.message} />
            <FieldError id="sub-cat-err" message={err.categoryId?.message} />

            <fieldset className="space-y-1.5">
              <legend className="mb-1.5 text-sm font-medium">{t('subscriptions.cycle')}</legend>
              <Controller
                control={control}
                name="cycle"
                render={({ field }) => (
                  <div role="radiogroup" className="grid grid-cols-2 gap-2">
                    {CYCLES.map((c) => (
                      <button
                        key={c}
                        type="button"
                        role="radio"
                        aria-checked={field.value === c}
                        onClick={() => field.onChange(c)}
                        className={cn(
                          'h-11 rounded-lg text-sm',
                          field.value === c
                            ? 'bg-primary font-semibold text-primary-foreground'
                            : 'bg-secondary hover:bg-accent',
                        )}
                      >
                        {t(`subscriptions.${c}`)}
                      </button>
                    ))}
                  </div>
                )}
              />
            </fieldset>

            <div className="space-y-1.5">
              <Label htmlFor="sub-start" id="sub-start-label">
                {t('subscriptions.startDate')}
              </Label>
              {/* Same flex wrapper as the end date: mobile Safari sizes a bare date input wider than its container. */}
              <div className="flex gap-2">
                <Controller
                  control={control}
                  name="startDate"
                  render={({ field }) => (
                    <DateField
                      id="sub-start"
                      value={field.value}
                      onChange={field.onChange}
                      invalid={!!err.startDate}
                      describedBy="sub-start-hint"
                      labelledBy="sub-start-label"
                      label={t('subscriptions.startDate')}
                      className="min-w-0 flex-1"
                    />
                  )}
                />
              </div>
              <p id="sub-start-hint" className="text-sm text-muted-foreground">
                <span className="block">{t('subscriptions.startHint')}</span>
                <span className="block">{t('subscriptions.startRecordHint')}</span>
              </p>
              <FieldError id="sub-start-err" message={err.startDate?.message} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sub-end" id="sub-end-label">
                {t('subscriptions.endDate')}
              </Label>
              <div className="flex gap-2">
                <Controller
                  control={control}
                  name="endDate"
                  render={({ field }) => (
                    <DateField
                      id="sub-end"
                      value={field.value}
                      onChange={(v) => field.onChange(v)}
                      min={startDate}
                      invalid={!!err.endDate}
                      describedBy={err.endDate ? 'sub-end-err' : undefined}
                      labelledBy="sub-end-label"
                      label={t('subscriptions.endDate')}
                      className="min-w-0 flex-1"
                    />
                  )}
                />
                {endDate && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={t('subscriptions.clearEndDate')}
                    onClick={() => setValue('endDate', '', { shouldValidate: true })}
                  >
                    <X className="size-5" />
                  </Button>
                )}
              </div>
              <FieldError id="sub-end-err" message={err.endDate?.message} />
            </div>
          </div>

          {ask ? (
            <div
              role="group"
              aria-labelledby="sub-ask"
              className="flex flex-col gap-2 border-t border-border px-4 pt-3 pb-3"
              data-testid="update-charges"
            >
              <p id="sub-ask" className="text-sm font-medium">
                {t('subscriptions.updateAsk', { count: ask.total })}
              </p>
              <Button type="button" disabled={formState.isSubmitting} onClick={() => choose('all')}>
                {t('subscriptions.updateAll', { total: ask.total })}
              </Button>
              {ask.thisMonth > 0 && ask.thisMonth < ask.total && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={formState.isSubmitting}
                  onClick={() => choose('thisMonth')}
                >
                  {t('subscriptions.updateMonth', { total: ask.thisMonth })}
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                disabled={formState.isSubmitting}
                onClick={() => choose('none')}
              >
                {t('subscriptions.updateNone')}
              </Button>
              <Button type="button" variant="ghost" onClick={() => setAsk(null)}>
                {t('common.cancel')}
              </Button>
            </div>
          ) : (
            <div className="flex gap-2 px-4 pt-3 pb-3">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => onOpenChange(false)}
              >
                {t('common.cancel')}
              </Button>
              <Button type="submit" className="flex-1" disabled={formState.isSubmitting}>
                {t('common.save')}
              </Button>
            </div>
          )}
        </form>
      </DrawerContent>
    </Drawer>
  );
}
