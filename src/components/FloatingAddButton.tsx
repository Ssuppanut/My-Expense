import { Plus } from 'lucide-react';

/** The round "+" button at the bottom right of the main pages. */
export function FloatingAddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="fixed right-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-40 inline-flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform hover:scale-105 active:scale-95 md:right-[max(1.5rem,calc(50%-320px-5rem))] md:bottom-8"
    >
      <Plus className="size-7" aria-hidden />
    </button>
  );
}
