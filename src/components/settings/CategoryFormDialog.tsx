import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Check } from 'lucide-react';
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
import {
  CATEGORY_COLORS,
  CATEGORY_ICONS,
  CategoryIcon,
  ICON_NAMES,
} from '@/components/CategoryIcon';
import type { Category } from '@/db/types';
import { addCategory, updateCategory } from '@/db/repo';
import { useTranslation } from 'react-i18next';
import { nameToStore } from '@/lib/categories';
import { cn } from '@/lib/utils';

const schema = z.object({
  name: z.string().trim().min(1, 'categories.nameRequired').max(30, 'categories.nameTooLong'),
  icon: z.string().refine((v) => v in CATEGORY_ICONS),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
});
type FormValues = z.infer<typeof schema>;

export function CategoryFormDialog({
  open,
  onOpenChange,
  category,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  category?: Category;
}) {
  const { t } = useTranslation();
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: category?.name ?? '',
      icon: category?.icon ?? 'utensils',
      color: category?.color ?? CATEGORY_COLORS[0]!,
    },
  });
  const { register, handleSubmit, control, formState } = form;
  const icon = useWatch({ control, name: 'icon' });
  const color = useWatch({ control, name: 'color' });

  const onSubmit = handleSubmit(async (values) => {
    const name = nameToStore(category, values.name, t);
    if (category) await updateCategory(category.id, { ...values, name });
    else await addCategory({ ...values, name });
    toast.success(t('categories.saved'));
    onOpenChange(false);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{category ? t('categories.edit') : t('categories.add')}</DialogTitle>
          <DialogDescription className="sr-only">{t('settings.categoriesDesc')}</DialogDescription>
        </DialogHeader>
        <form onSubmit={(e) => void onSubmit(e)} className="space-y-4" noValidate>
          <div className="flex items-end gap-3">
            <CategoryIcon icon={icon} color={color} size="lg" />
            <div className="flex-1 space-y-2">
              <Label htmlFor="cat-name">{t('categories.name')}</Label>
              <Input
                id="cat-name"
                placeholder={t('categories.namePlaceholder')}
                aria-invalid={!!formState.errors.name}
                aria-describedby={formState.errors.name ? 'cat-name-err' : undefined}
                {...register('name')}
              />
            </div>
          </div>
          {formState.errors.name && (
            <p id="cat-name-err" className="-mt-2 text-sm text-destructive">
              {t(formState.errors.name.message ?? '')}
            </p>
          )}

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">{t('categories.icon')}</legend>
            <Controller
              control={control}
              name="icon"
              render={({ field }) => (
                <div
                  role="radiogroup"
                  aria-label={t('categories.icon')}
                  className="grid max-h-44 grid-cols-6 gap-1 overflow-y-auto"
                >
                  {ICON_NAMES.map((name) => {
                    const Icon = CATEGORY_ICONS[name]!;
                    const on = field.value === name;
                    return (
                      <button
                        key={name}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        aria-label={name}
                        onClick={() => field.onChange(name)}
                        className={cn(
                          'flex size-11 items-center justify-center rounded-lg border-2',
                          on ? 'border-primary bg-secondary' : 'border-transparent hover:bg-accent',
                        )}
                      >
                        <Icon className="size-5" aria-hidden />
                      </button>
                    );
                  })}
                </div>
              )}
            />
          </fieldset>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">{t('categories.color')}</legend>
            <Controller
              control={control}
              name="color"
              render={({ field }) => (
                <div
                  role="radiogroup"
                  aria-label={t('categories.color')}
                  className="grid grid-cols-6 gap-2"
                >
                  {CATEGORY_COLORS.map((c) => {
                    const on = field.value.toUpperCase() === c;
                    return (
                      <button
                        key={c}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        aria-label={c}
                        onClick={() => field.onChange(c)}
                        className={cn(
                          'flex size-11 items-center justify-center rounded-full ring-offset-2 ring-offset-background',
                          on && 'ring-2 ring-foreground',
                        )}
                        style={{ backgroundColor: c }}
                      >
                        {on && <Check className="size-5 text-white" aria-hidden />}
                      </button>
                    );
                  })}
                </div>
              )}
            />
          </fieldset>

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
