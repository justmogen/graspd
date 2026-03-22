/**
 * Mirrors:
 *   GET  /admin/documents     → useDocuments  (list, pollable)
 *   GET  /admin/documents/:id → useDocument   (single)
 */

import { useQuery } from '@tanstack/react-query';
import { getDocument, listDocuments } from '../api/documents.api';
import type { ListDocumentsParams } from '../types/upload-contracts';

// ─── Query keys 
export const documentsKeys = {
  all: ['documents'] as const,
  list: (p: ListDocumentsParams = {}) => ['documents', 'list', p] as const,
  detail: (id: string) => ['documents', 'detail', id] as const,
};

// ─── List 
/**
 * Fetches the document list. Re-polls every `refetchInterval` ms while any
 * document is still in an active pipeline step (not done/failed), so the
 * ProcessingQueue updates automatically without manual refresh.
 */
export function useDocuments(
  params: ListDocumentsParams = {},
  options: { refetchInterval?: number } = {},
) {
  return useQuery({
    queryKey: documentsKeys.list(params),
    queryFn: () => listDocuments(params),
    // Poll only while there is active pipeline work.
    refetchInterval: (query) => {
      const interval = options.refetchInterval ?? 5_000;
      const hasActive =
        query.state.data?.documents.some(
          (d) => d.pipelineStep !== 'done' && d.pipelineStep !== 'failed',
        ) ?? false;
      return hasActive ? interval : false;
    },
    refetchIntervalInBackground: false,
  });
}

// Single 
export function useDocument(id: string | null) {
  return useQuery({
    queryKey: documentsKeys.detail(id ?? ''),
    queryFn: () => getDocument(id!),
    enabled: !!id,
  });
}

export function useDocumentsWithCursor(
  cursor: string | null,
  params: Omit<ListDocumentsParams, 'cursor'> = {},
  options: { refetchInterval?: number } = {},
) {
  return useQuery({
    queryKey: documentsKeys.list({ ...params, cursor: cursor ?? undefined }),
    queryFn: () => listDocuments({ ...params, cursor: cursor ?? undefined }),
    refetchInterval: (query) => {
      const interval = options.refetchInterval ?? 5_000;
      const hasActive =
        query.state.data?.documents.some(
          (d) => d.pipelineStep !== 'done' && d.pipelineStep !== 'failed',
        ) ?? false;
      return hasActive ? interval : false;
    },
    refetchIntervalInBackground: false,
  });
}
