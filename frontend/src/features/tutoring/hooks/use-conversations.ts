import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { listConversations, deleteConversation, type Conversation } from '@/lib/conversation-api';

export const conversationKeys = {
  all: ['conversations', 'list'] as const,
};

export function useConversations() {
  return useQuery<Conversation[]>({
    queryKey: conversationKeys.all,
    queryFn: () => listConversations(),
    staleTime: 1000 * 60,
  });
}

export function useDeleteConversation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (conversationId: string) => deleteConversation(conversationId),
    onSuccess: (_, deletedId) => {
      queryClient.setQueryData<Conversation[]>(conversationKeys.all, (old) => {
        if (!old) return [];
        return old.filter((c) => c.id !== deletedId);
      });

      void queryClient.invalidateQueries({ queryKey: conversationKeys.all });
    },
  });
}
