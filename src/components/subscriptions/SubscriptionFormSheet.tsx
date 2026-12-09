import { useForm, useWatch, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Switch } from '@/components/ui/switch';
import { hundredthsToAmountInput } from '@/components/quick-add/amount-input';
import { db } from '@/db/db';
import { createRecurringRule, updateRecurringRule } from '@/db/repo';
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
    backfill: z.boolean(),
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
      backfill: false,
    },
  });
  const startDate = useWatch({ control, name: 'startDate' });
  const endDate = useWatch({ control, name: 'endDate' });
  const err = formState.errors;

  const onSubmit = handleSubmit(async (v) => {
    const input = {
      title: v.title,
      amount: parseLocalAmount(v.amount)!,
      categoryId: v.categoryId,
      cycle: v.cycle,
      startDate: v.startDate,
      endDate: v.endDate || undefined,
    };
    if (rule) await updateRecurringRule(rule.id, input);
    else await createRecurringRule(input, v.backfill);
    onOpenChange(false);
    toast.success(t('subscriptions.saved'));
    // Record anything already due (today's bill, or back-filled ones) right away.
    const created = await runSubscriptions(db);
    if (created.length > 0) toast(t('subscriptions.generated', { count: created.length }));
  });

  return (
    <Drawer open={open} onOpenChange={onOpenChange} repositionInputs={false}>
      <DrawerContent aria-describedby="sub-form-desc">
        <form onSubmit={onSubmit} noValidate className="flex min-h-0 flex-col">
          <div className="px-4 pt-2 pb-1">
            <DrawerTitle>
              {rule ? t('subscriptions.formEdit') : t('subscriptions.formNew')}
            </DrawerTitle>
            <DrawerDescription id="sub-form-desc" className={cn(!rule && 'sr-only')}>
              {rule ? t('subscriptions.formDesc') : t('subscriptions.autoNote')}
            </DrawerDescription>
          </div>

          <div className="min-h-0 space-y-4 overflow-y-auto px-4 py-3">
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
              <Label htmlFor="sub-start">{t('subscriptions.startDate')}</Label>
              <Input
                id="sub-start"
                type="date"
                aria-invalid={!!err.startDate}
                aria-describedby="sub-start-hint"
                {...register('startDate')}
              />
              <p id="sub-start-hint" className="text-sm text-muted-foreground">
                {t('subscriptions.startHint')}
              </p>
              <FieldError id="sub-start-err" message={err.startDate?.message} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sub-end">{t('subscriptions.endDate')}</Label>
              <div className="flex gap-2">
                <Input
                  id="sub-end"
                  type="date"
                  min={startDate}
                  aria-invalid={!!err.endDate}
                  aria-describedby={err.endDate ? 'sub-end-err' : undefined}
                  className="min-w-0 flex-1"
                  {...register('endDate')}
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

            {!rule && startDate < today && (
              <div className="flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <Label htmlFor="sub-backfill">{t('subscriptions.backfill')}</Label>
                  <p className="text-sm text-muted-foreground">{t('subscriptions.backfillHint')}</p>
                </div>
                <Controller
                  control={control}
                  name="backfill"
                  render={({ field }) => (
                    <Switch
                      id="sub-backfill"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  )}
                />
              </div>
            )}
          </div>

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
        </form>
      </DrawerContent>
    </Drawer>
  );
}
