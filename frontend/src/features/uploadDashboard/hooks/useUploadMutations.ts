/**
 * useUploadMutations.ts — TanStack Query mutation hooks for the upload dashboard.
 *
 * Mirrors:
 *   POST   /admin/upload                → useIngestDocument
 *   POST   /admin/documents/:id/retry   → useRetryDocument
 *   DELETE /admin/documents/:id         → useDeleteDocument
 *
 * Each hook exposes the full MutationResult so components can react to
 * isPending / isSuccess / isError / data / error without managing their
 * own loading state. On success, the documents list query is invalidated
 * so ProcessingQueue re-fetches automatically.
 */

import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ingestDocument,
  retryDocument,
  deleteDocument,
  type UploadMetadata,
  type UploadResponse,
  type RetryResponse,
  type DeleteResponse,
} from '../api/upload.api';
import { documentsKeys } from './useDocuments';

// ─── Ingest ───────────────────────────────────────────────────────────────────

export function useIngestDocument() {
  const qc = useQueryClient();
  return useMutation<UploadResponse, Error, { file: File; metadata: UploadMetadata }>({
    mutationFn: ({ file, metadata }) => ingestDocument(file, metadata),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: documentsKeys.all });
    },
  });
}

// ─── Retry ────────────────────────────────────────────────────────────────────

export function useRetryDocument() {
  const qc = useQueryClient();
  return useMutation<RetryResponse, Error, string>({
    mutationFn: (documentId) => retryDocument(documentId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: documentsKeys.all });
    },
  });
}

// ─── Delete ───────────────────────────────────────────────────────────────────

export function useDeleteDocument() {
  const qc = useQueryClient();
  return useMutation<DeleteResponse, Error, string>({
    mutationFn: (documentId) => deleteDocument(documentId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: documentsKeys.all });
    },
  });
}
