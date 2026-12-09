import { NavLink, Outlet, useLocation } from 'react-router';
import { CalendarClock, LayoutDashboard, List, Plus, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';
import { QuickAddProvider } from '@/components/quick-add/QuickAddProvider';
import { useQuickAdd } from '@/components/quick-add/context';
import { Toaster } from '@/components/ui/sonner';
import { useRecurringRunner } from '@/hooks/useRecurringRunner';
import { useLocale } from '@/hooks/useLocale';

const TABS = [
  { to: '/', label: 'nav.dashboard', icon: LayoutDashboard, end: true },
  { to: '/transactions', label: 'nav.transactions', icon: List, end: false },
  { to: '/subscriptions', label: 'nav.subscriptions', icon: CalendarClock, end: false },
  { to: '/settings', label: 'nav.settings', icon: Settings, end: false },
] as const;

function Fab() {
  const { t } = useTranslation();
  const { open } = useQuickAdd();
  return (
    <button
      type="button"
      onClick={() => open()}
      aria-label={t('quickAdd.open')}
      className="fixed right-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-40 inline-flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform hover:scale-105 active:scale-95 md:right-[max(1.5rem,calc(50%-320px-5rem))] md:bottom-8"
    >
      <Plus className="size-7" aria-hidden />
    </button>
  );
}

export function Layout() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const locale = useLocale();
  const showFab = pathname === '/' || pathname === '/transactions';
  useRecurringRunner();

  return (
    <QuickAddProvider>
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-background p-3 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        {t('app.skipToContent')}
      </a>
      <div className="min-h-dvh md:pl-24">
        <nav
          aria-label={t('nav.label')}
          className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:inset-y-0 md:right-auto md:left-0 md:w-24 md:border-t-0 md:border-r md:pt-6"
        >
          <ul className="mx-auto flex max-w-[640px] md:flex-col md:gap-2">
            {TABS.map(({ to, label, icon: Icon, end }) => (
              <li key={to} className="flex-1 md:flex-none">
                <NavLink
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    cn(
                      'flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium transition-colors',
                      isActive ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={cn(
                          'flex h-8 w-14 items-center justify-center rounded-full',
                          isActive && 'bg-secondary',
                        )}
                      >
                        <Icon className="size-5" aria-hidden />
                      </span>
                      <span className="max-w-full truncate px-1 whitespace-nowrap">{t(label)}</span>
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <main
          id="main"
          className="mx-auto w-full max-w-[640px] px-4 pt-4 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-12"
        >
          {/* Remount the page when the language or currency changes so every date and amount is formatted again. */}
          <Outlet key={`${locale.language}-${locale.currency}`} />
        </main>
        {showFab && <Fab />}
      </div>
      <Toaster />
    </QuickAddProvider>
  );
}
