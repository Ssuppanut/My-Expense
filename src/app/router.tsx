import { createBrowserRouter, Link, useRouteError } from 'react-router';
import { AlertTriangle } from 'lucide-react';
import { Layout } from './Layout';
import { DashboardPage } from './pages/DashboardPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { EmptyState } from '@/components/ui/states';
import { Button } from '@/components/ui/button';
import { strings } from '@/lib/strings';

function RouteError() {
  const error = useRouteError();
  console.error(error);
  return (
    <EmptyState
      icon={AlertTriangle}
      title={strings.common.error}
      description={strings.common.errorDesc}
    >
      <Button onClick={() => window.location.reload()}>{strings.common.reload}</Button>
    </EmptyState>
  );
}

function NotFound() {
  return (
    <EmptyState icon={AlertTriangle} title={strings.common.notFound}>
      <Button asChild>
        <Link to="/">{strings.common.goHome}</Link>
      </Button>
    </EmptyState>
  );
}

export const router = createBrowserRouter([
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
            path: 'settings/categories',
            lazy: () =>
              import('./pages/CategoriesPage').then((m) => ({ Component: m.CategoriesPage })),
          },
          {
            path: 'settings/recurring',
            lazy: () =>
              import('./pages/RecurringPage').then((m) => ({ Component: m.RecurringPage })),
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
