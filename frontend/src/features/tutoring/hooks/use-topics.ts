import { useQuery } from '@tanstack/react-query';

import * as ragApi from '@/features/rag/api/rag.api';

// ─── Query Keys ───────────────────────────────────────────────────────────────
// Centralised here so any hook can invalidate related keys.

export const ragKeys = {
  topics: (grade: number, subject: string) => ['rag', 'topics', grade, subject] as const,
};

// ─── Hooks ────────────────────────────────────────────────────────────────────

export function useTopics(grade: number, subject: string) {
  return useQuery({
    queryKey: ragKeys.topics(grade, subject),
    queryFn: () => ragApi.getTopics(grade, subject),
    staleTime: 5 * 60 * 1000,
    enabled: !!grade && !!subject,
  });
}
