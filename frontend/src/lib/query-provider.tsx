/**
 * Defaults:
 *   • staleTime  — 2 min  (data considered fresh)
 *   • gcTime     — 5 min  (unused cache evicted)
 *   • retry      — 2 with exponential backoff
 */

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MutationCache, QueryCache } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { notifyError, toErrorDedupeKey } from './error-notifier';

// Exported singleton so non-React files (like zustand stores) can invalidate queries
// eslint-disable-next-line react-refresh/only-export-components
export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error) => {
      notifyError(error, {
        source: 'query',
        dedupeKey: toErrorDedupeKey(error),
      });
    },
  }),
  mutationCache: new MutationCache({
    onError: (error) => {
      notifyError(error, {
        source: 'mutation',
        dedupeKey: toErrorDedupeKey(error),
      });
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 2 * 60 * 1000, // 2 minutes
      gcTime: 5 * 60 * 1000, // 5 minutes
      retry: 2,
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 30_000),
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
    },
    mutations: {
      retry: 1,
    },
  },
});

export function QueryProvider({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
