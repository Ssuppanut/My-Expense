import { Link } from 'react-router';
import { ChevronLeft } from 'lucide-react';
import { strings } from '@/lib/strings';

export function PageHeader({
  title,
  backTo,
  action,
}: {
  title: string;
  backTo?: string;
  action?: React.ReactNode;
}) {
  return (
    <header className="mb-4 flex min-h-11 items-center gap-1">
      {backTo && (
        <Link
          to={backTo}
          aria-label={strings.common.back}
          className="-ml-2 inline-flex size-11 items-center justify-center rounded-lg hover:bg-accent"
        >
          <ChevronLeft className="size-6" aria-hidden />
        </Link>
      )}
      <h1 className="flex-1 text-xl font-bold">{title}</h1>
      {action}
    </header>
  );
}
