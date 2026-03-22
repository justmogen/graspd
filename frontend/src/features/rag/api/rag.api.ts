/**
 * rag.api.ts — Typed API functions for the RAG feature.
 *
 * All functions return the unwrapped data payload.
 * Consumed by TanStack Query hooks — never called directly from components.
 *
 * Usage in hooks:
 *   queryFn: () => ragApi.getSubjects()
 *   queryFn: () => ragApi.getTopics(grade, subjectId)
 */

import api from '@/lib/api-client';
import type {
  RagSubjectsResponse,
  RagTaxonomyResponse,
  TopicsResponse,
} from '@/features/tutoring/types';

// GET /rag/subjects
export async function getSubjects(): Promise<RagSubjectsResponse> {
  const response = await api.get('/rag/subjects');
  return response.data as RagSubjectsResponse;
}

// GET /rag/topics?grade=X&subjectId=Y
export async function getTopics(grade: number, subjectId: string): Promise<TopicsResponse> {
  const { data } = await api.get<TopicsResponse>('/rag/topics', {
    params: { grade, subjectId },
  });
  return data;
}

// GET /rag/taxonomy?grade=X
export async function getTaxonomy(grade: number): Promise<RagTaxonomyResponse> {
  const response = await api.get('/rag/taxonomy', {
    params: { grade },
  });
  return response.data as RagTaxonomyResponse;
}
