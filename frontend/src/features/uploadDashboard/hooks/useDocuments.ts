/**
 * useDocuments.ts — TanStack Query hooks for reading admin documents.
 *
 * Mirrors:
 *   GET  /admin/documents     → useDocuments  (list, pollable)
 *   GET  /admin/documents/:id → useDocument   (single)
 */

import { useQuery } from '@tanstack/react-query';
import { listDocuments, getDocument, type ListDocumentsParams } from '../api/upload.api';

// ─── Query keys ───────────────────────────────────────────────────────────────

export const documentsKeys = {
  all: ['documents'] as const,
  list: (p: ListDocumentsParams = {}) => ['documents', 'list', p] as const,
  detail: (id: string) => ['documents', 'detail', id] as const,
};

// ─── List ─────────────────────────────────────────────────────────────────────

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
    // Default: poll every 5 s while the page is focused
    refetchInterval: options.refetchInterval ?? 5_000,
    refetchIntervalInBackground: false,
  });
}

// ─── Single ───────────────────────────────────────────────────────────────────

export function useDocument(id: string | null) {
  return useQuery({
    queryKey: documentsKeys.detail(id ?? ''),
    queryFn: () => getDocument(id!),
    enabled: !!id,
  });
}
