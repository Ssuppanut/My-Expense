import { Delete } from 'lucide-react';
import { strings } from '@/lib/strings';
import type { KeypadKey } from './amount-input';

const KEYS: KeypadKey[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back'];

export function Keypad({ onKey }: { onKey: (k: KeypadKey) => void }) {
  return (
    <div role="group" aria-label={strings.quickAdd.keypad} className="grid grid-cols-3 gap-1.5">
      {KEYS.map((k) => (
        <button
          key={k}
          type="button"
          onClick={() => onKey(k)}
          aria-label={
            k === 'back' ? strings.quickAdd.backspace : k === '.' ? strings.quickAdd.decimal : k
          }
          className="flex h-11 items-center justify-center rounded-lg bg-secondary text-xl font-medium tabular transition-colors select-none hover:bg-secondary/70 active:bg-accent"
        >
          {k === 'back' ? <Delete className="size-6" aria-hidden /> : k}
        </button>
      ))}
    </div>
  );
}
