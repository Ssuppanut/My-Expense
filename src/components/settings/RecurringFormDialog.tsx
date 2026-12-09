import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Switch } from '@/components/ui/switch';
import type { Category, RecurringRule } from '@/db/types';
import { saveRecurringRule } from '@/db/repo';
import { runRecurring } from '@/db/recurring';
import { db } from '@/db/db';
import { currentMonth, isValidMonth } from '@/lib/dates';
import { MAX_AMOUNT, decimalSeparator, parseLocalAmount } from '@/lib/money';
import { hundredthsToAmountInput } from '@/components/quick-add/amount-input';
import { useTranslation } from 'react-i18next';

const schema = z.object({
  amount: z.string().refine((v) => {
    const s = parseLocalAmount(v);
    return s !== null && s > 0 && s <= MAX_AMOUNT;
  }, 'recurring.amountInvalid'),
  categoryId: z.string().min(1),
  note: z.string().max(200),
  dayOfMonth: z.coerce
    .number<string>()
    .int()
    .min(1, 'recurring.dayInvalid')
    .max(31, 'recurring.dayInvalid'),
  startMonth: z.string().refine(isValidMonth),
  active: z.boolean(),
});
type FormInput = z.input<typeof schema>;
type FormOutput = z.output<typeof schema>;

export function RecurringFormDialog({
  open,
  onOpenChange,
  rule,
  categories,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  rule?: RecurringRule;
  categories: Category[];
}) {
  const { t } = useTranslation();
  const choices = categories.filter((c) => !c.archived || c.id === rule?.categoryId);
  const { register, handleSubmit, control, formState } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(schema),
    defaultValues: {
      amount: rule ? hundredthsToAmountInput(rule.amount).replace('.', decimalSeparator()) : '',
      categoryId: rule?.categoryId ?? choices[0]?.id ?? '',
      note: rule?.note ?? '',
      dayOfMonth: String(rule?.dayOfMonth ?? 1),
      startMonth: rule?.startMonth ?? currentMonth(),
      active: rule?.active ?? true,
    },
  });
  const err = formState.errors;

  const onSubmit = handleSubmit(async (v) => {
    const note = v.note.trim();
    await saveRecurringRule({
      id: rule?.id,
      amount: parseLocalAmount(v.amount)!,
      categoryId: v.categoryId,
      dayOfMonth: v.dayOfMonth,
      startMonth: v.startMonth,
      active: v.active,
      ...(note ? { note } : {}),
    });
    toast.success(t('recurring.saved'));
    onOpenChange(false);
    await runRecurring(db);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{rule ? t('recurring.edit') : t('recurring.add')}</DialogTitle>
          <DialogDescription>{t('recurring.dayHint')}</DialogDescription>
        </DialogHeader>
        <form onSubmit={(e) => void onSubmit(e)} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="rr-amount">{t('recurring.amount')}</Label>
            <Input
              id="rr-amount"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              aria-invalid={!!err.amount}
              aria-describedby={err.amount ? 'rr-amount-err' : undefined}
              className="tabular"
              {...register('amount')}
            />
            {err.amount && (
              <p id="rr-amount-err" className="text-sm text-destructive">
                {t(err.amount.message ?? '')}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="rr-cat">{t('recurring.category')}</Label>
            <NativeSelect id="rr-cat" {...register('categoryId')}>
              {choices.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="space-y-2">
            <Label htmlFor="rr-note">{t('recurring.note')}</Label>
            <Input id="rr-note" placeholder={t('quickAdd.notePlaceholder')} {...register('note')} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="rr-day">{t('recurring.dayOfMonth')}</Label>
              <Input
                id="rr-day"
                type="number"
                inputMode="numeric"
                min={1}
                max={31}
                aria-invalid={!!err.dayOfMonth}
                aria-describedby={err.dayOfMonth ? 'rr-day-err' : undefined}
                {...register('dayOfMonth')}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="rr-start">{t('recurring.startMonth')}</Label>
              <Input id="rr-start" type="month" {...register('startMonth')} />
            </div>
          </div>
          {err.dayOfMonth && (
            <p id="rr-day-err" className="-mt-2 text-sm text-destructive">
              {t(err.dayOfMonth.message ?? '')}
            </p>
          )}
          <div className="flex items-center justify-between">
            <Label htmlFor="rr-active">{t('recurring.active')}</Label>
            <Controller
              control={control}
              name="active"
              render={({ field }) => (
                <Switch id="rr-active" checked={field.value} onCheckedChange={field.onChange} />
              )}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" disabled={formState.isSubmitting}>
              {t('common.save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
