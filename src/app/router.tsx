import { createBrowserRouter, Link, useRouteError } from 'react-router';
import { AlertTriangle } from 'lucide-react';
import { Layout } from './Layout';
import { DashboardPage } from './pages/DashboardPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { SettingsPage } from './pages/SettingsPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { RecurringPage } from './pages/RecurringPage';
import { DataPage } from './pages/DataPage';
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
          { path: 'settings', element: <SettingsPage /> },
          { path: 'settings/categories', element: <CategoriesPage /> },
          { path: 'settings/recurring', element: <RecurringPage /> },
          { path: 'settings/data', element: <DataPage /> },
          { path: '*', element: <NotFound /> },
        ],
      },
    ],
  },
]);
