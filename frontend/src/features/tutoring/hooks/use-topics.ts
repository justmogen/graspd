/**
 * Calls GET /api/rag/topics?grade=X&subject=Y and returns
 * the strands/sub-strands populated from ingested curriculum data.
 *
 * Results are cached per grade+subject combination with a 5-minute
 * stale time (topic trees don't change often).
 */

import { useQuery } from '@tanstack/react-query';

import { apiFetch } from '@/lib/api-client';
import type { TopicsResponse } from '../types';

export function useTopics(grade: number, subject: string) {
  return useQuery<TopicsResponse>({
    queryKey: ['topics', grade, subject],
    queryFn: () => apiFetch<TopicsResponse>(`/rag/topics?grade=${grade}&subject=${subject}`),
    staleTime: 5 * 60 * 1000, // 5 minutes
    enabled: !!grade && !!subject,
  });
}
