import { RouterProvider, createRouter } from '@tanstack/react-router';

import { AppErrorBoundary } from './components/shared/app-error-boundary';
import { GlobalErrorNotifier } from './components/shared/global-error-notifier';
import { QueryProvider } from './lib/query-provider';
import { routeTree } from './routeTree.gen';

const router = createRouter({ routeTree });

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

export default function App() {
  return (
    <QueryProvider>
      <AppErrorBoundary>
        <RouterProvider router={router} />
      </AppErrorBoundary>
      <GlobalErrorNotifier />
    </QueryProvider>
  );
}
