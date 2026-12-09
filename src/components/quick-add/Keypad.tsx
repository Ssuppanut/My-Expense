import { Delete } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { KeypadKey } from './amount-input';
import { decimalSeparator } from '@/lib/money';

const KEYS: KeypadKey[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back'];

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
    <div role="group" aria-label={t('quickAdd.keypad')} className="grid grid-cols-3 gap-1.5">
      {KEYS.map((k) =>
        k === '.' && decimals === 0 ? (
          <span key={k} aria-hidden />
        ) : (
          <button
            key={k}
            type="button"
            onClick={() => onKey(k)}
            aria-label={
              k === 'back' ? t('quickAdd.backspace') : k === '.' ? t('quickAdd.decimal') : k
            }
            className="flex h-11 items-center justify-center rounded-lg bg-secondary text-xl font-medium tabular transition-colors select-none hover:bg-secondary/70 active:bg-accent"
          >
            {k === 'back' ? <Delete className="size-6" aria-hidden /> : k === '.' ? sep : k}
          </button>
        ),
      )}
    </div>
  );
}
