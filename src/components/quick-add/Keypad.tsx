import { Delete } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { OPERATOR_SYMBOL, isOperator, type KeypadKey, type Operator } from './amount-input';
import { decimalSeparator } from '@/lib/money';
import { cn } from '@/lib/utils';

// Four columns: three of digits, one of operators.
const KEYS: KeypadKey[] = [
  '1',
  '2',
  '3',
  '/',
  '4',
  '5',
  '6',
  '*',
  '7',
  '8',
  '9',
  '-',
  '.',
  '0',
  'back',
  '+',
];

const OPERATOR_LABEL: Record<Operator, string> = {
  '+': 'quickAdd.plus',
  '-': 'quickAdd.minus',
  '*': 'quickAdd.times',
  '/': 'quickAdd.divide',
};

export function Keypad({
  onKey,
  decimals = 2,
}: {
  onKey: (k: KeypadKey) => void;
  /** 0 hides the decimal key, for currencies without minor units */
  decimals?: number;
}) {
  const { t } = useTranslation();
  const sep = decimalSeparator();
  return (
    <div role="group" aria-label={t('quickAdd.keypad')} className="grid grid-cols-4 gap-1.5">
      {KEYS.map((k) =>
        k === '.' && decimals === 0 ? (
          <span key={k} aria-hidden />
        ) : (
          <button
            key={k}
            type="button"
            onClick={() => onKey(k)}
            aria-label={
              k === 'back'
                ? t('quickAdd.backspace')
                : k === '.'
                  ? t('quickAdd.decimal')
                  : isOperator(k)
                    ? t(OPERATOR_LABEL[k])
                    : k
            }
            className={cn(
              'flex h-11 items-center justify-center rounded-lg text-xl font-medium tabular transition-colors select-none',
              isOperator(k)
                ? 'bg-foreground/10 hover:bg-foreground/15 active:bg-foreground/20'
                : 'bg-secondary hover:bg-secondary/70 active:bg-accent',
            )}
          >
            {k === 'back' ? (
              <Delete className="size-6" aria-hidden />
            ) : k === '.' ? (
              sep
            ) : isOperator(k) ? (
              OPERATOR_SYMBOL[k]
            ) : (
              k
            )}
          </button>
        ),
      )}
    </div>
  );
}
