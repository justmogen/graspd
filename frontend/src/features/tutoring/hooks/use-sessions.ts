import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { listSessions, deleteSession, type Session } from '@/lib/session-api';

export const sessionKeys = {
  all: ['sessions', 'list'] as const,
};

export function useSessions() {
  return useQuery<Session[]>({
    queryKey: sessionKeys.all,
    queryFn: () => listSessions(),
    staleTime: 1000 * 60, // 1 minute
  });
}

export function useDeleteSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (sessionId: string) => deleteSession(sessionId),
    onSuccess: (_, deletedId) => {
      // Optimistically remove from list
      queryClient.setQueryData<Session[]>(sessionKeys.all, (old) => {
        if (!old) return [];
        return old.filter((s) => s.id !== deletedId);
      });
      // Invalidate to be safe
      void queryClient.invalidateQueries({ queryKey: sessionKeys.all });
    },
  });
}
