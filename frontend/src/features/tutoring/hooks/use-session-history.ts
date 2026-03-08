/**
 *TanStack Query hook for conversation history.
 *
 * Fetches prior messages when the tutoring page mounts with a sessionId.
 * Returns them in the same shape as ChatMessage so the store can hydrate directly.
 */

import { useQuery } from '@tanstack/react-query';
import { getSessionMessages } from '@/lib/session-api';
import type { ChatMessage } from '@/features/tutoring/types';

export function useSessionHistory(sessionId: string | null) {
  return useQuery({
    queryKey: ['session-messages', sessionId],
    queryFn: async (): Promise<ChatMessage[]> => {
      if (!sessionId) return [];
      const messages = await getSessionMessages(sessionId);
      // Convert DB shape → ChatMessage shape used by the store
      return messages.map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        createdAt: new Date(m.createdAt).getTime(),
      }));
    },
    enabled: !!sessionId, // don't run if no sessionId
    staleTime: Infinity, // don't refetch — history doesn't change mid-session
    gcTime: 1000 * 60 * 30, // keep in cache 30 min
  });
}
