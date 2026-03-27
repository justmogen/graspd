//react query hook for loading recent sessions with caching.

import { useQuery } from '@tanstack/react-query';

import { listSessions } from '@/lib/session-api';
import type { Session } from '@/lib/session-api';

export type { Session };

export function useRecentSessions(limit = 20) {
  return useQuery<Session[], Error>({
    queryKey: ['sessions', 'list', limit] as const,
    queryFn: () => listSessions({ limit }),
    staleTime: 60_000,
  });
}
