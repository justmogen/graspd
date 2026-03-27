/**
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
  deleteDocument,
  ingestDocument,
  retryDocument,
} from '../api/documents.api';
import type {
  DeleteResponse,
  RetryOptions,
  RetryResponse,
  UploadMetadata,
  UploadResponse,
} from '../types/upload-contracts';
import { documentsKeys } from './useDocuments';
import { ragKeys } from '@/features/tutoring/hooks/use-topics';

// ─── Ingest
export function useIngestDocument() {
  const qc = useQueryClient();
  return useMutation<UploadResponse, Error, { file: File; metadata: UploadMetadata }>({
    mutationFn: ({ file, metadata }) => ingestDocument(file, metadata),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: documentsKeys.all });
      void qc.invalidateQueries({ queryKey: ragKeys.all });
    },
  });
}

// ─── Retry 
export function useRetryDocument() {
  const qc = useQueryClient();
  return useMutation<RetryResponse, Error, { documentId: string; opts?: RetryOptions }>({
    mutationFn: ({ documentId, opts }) => retryDocument(documentId, opts),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: documentsKeys.all });
      void qc.invalidateQueries({ queryKey: ragKeys.all });
    },
  });
}

// ─── Delete
export function useDeleteDocument() {
  const qc = useQueryClient();
  return useMutation<DeleteResponse, Error, string>({
    mutationFn: (documentId) => deleteDocument(documentId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: documentsKeys.all });
      void qc.invalidateQueries({ queryKey: ragKeys.all });
    },
  });
}
