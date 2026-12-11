import { createBrowserRouter, Link, useRouteError } from 'react-router';
import { AlertTriangle } from 'lucide-react';
import { Layout } from './Layout';
import { DashboardPage } from './pages/DashboardPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { EmptyState } from '@/components/ui/states';
import { Button } from '@/components/ui/button';
import { useTranslation } from 'react-i18next';

function RouteError() {
  const { t } = useTranslation();
  const error = useRouteError();
  console.error(error);
  return (
    <EmptyState icon={AlertTriangle} title={t('common.error')} description={t('common.errorDesc')}>
      <Button onClick={() => window.location.reload()}>{t('common.reload')}</Button>
    </EmptyState>
  );
}

function NotFound() {
  const { t } = useTranslation();
  return (
    <EmptyState icon={AlertTriangle} title={t('common.notFound')}>
      <Button asChild>
        <Link to="/">{t('common.goHome')}</Link>
      </Button>
    </EmptyState>
  );
}

export const router = createBrowserRouter([
  {
    // Public page: no tab bar and no welcome screen.
    path: 'privacy',
    errorElement: <RouteError />,
    lazy: () => import('./pages/PrivacyPage').then((m) => ({ Component: m.PrivacyPage })),
  },
  {
    element: <Layout />,
    errorElement: <RouteError />,
    children: [
      {
        errorElement: <RouteError />,
        children: [
          { index: true, element: <DashboardPage /> },
          { path: 'transactions', element: <TransactionsPage /> },
          {
            path: 'settings',
            lazy: () => import('./pages/SettingsPage').then((m) => ({ Component: m.SettingsPage })),
          },
          {
            path: 'subscriptions',
            lazy: () =>
              import('./pages/SubscriptionsPage').then((m) => ({
                Component: m.SubscriptionsPage,
              })),
          },
          {
            path: 'settings/categories',
            lazy: () =>
              import('./pages/CategoriesPage').then((m) => ({ Component: m.CategoriesPage })),
          },
          {
            path: 'settings/data',
            lazy: () => import('./pages/DataPage').then((m) => ({ Component: m.DataPage })),
          },
          { path: '*', element: <NotFound /> },
        ],
      },
    ],
  },
]);
