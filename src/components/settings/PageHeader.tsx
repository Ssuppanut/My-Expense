import { Link } from 'react-router';
import { ChevronLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export function PageHeader({
  title,
  backTo,
  action,
}: {
  title: string;
  backTo?: string;
  action?: React.ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <header className="mb-4 flex min-h-11 items-center gap-1">
      {backTo && (
        <Link
          to={backTo}
          aria-label={t('common.back')}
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
