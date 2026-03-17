/**
 * rag.api.ts — Typed API functions for the RAG feature.
 *
 * All functions return the unwrapped data payload.
 * Consumed by TanStack Query hooks — never called directly from components.
 *
 * Usage in hooks:
 *   queryFn: () => ragApi.getTopics(grade, subject)
 *   queryFn: () => ragApi.getDocuments()
 */

import api from '@/lib/api-client';
import type { TopicsResponse } from '@/features/tutoring/types';

// GET /rag/topics?grade=X&subject=Y
export async function getTopics(grade: number, subject: string): Promise<TopicsResponse> {
  const { data } = await api.get<TopicsResponse>('/rag/topics', {
    params: { grade, subject },
  });
  return data;
}
