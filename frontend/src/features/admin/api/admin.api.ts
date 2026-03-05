/**
 * admin.api.ts — Typed API functions for the admin feature.
 *
 * All functions return the unwrapped data payload.
 * Consumed by TanStack Query hooks + direct imperative calls until those
 * components are migrated to useMutation.
 */

import api from '@/lib/api-client';

// ─── Types ────────────────────────────────────────────────────────────────────

/** Granular pipeline steps tracked by the backend ingestion pipeline. */
export type PipelineStep =
  | 'uploading'
  | 'queued'
  | 'parsing'
  | 'chunked'
  | 'captioning'
  | 'embedding'
  | 'qa_generating'
  | 'done'
  | 'failed';

/** Simplified display status derived from PipelineStep for UI components. */
export type DocumentStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface UploadMetadata {
  grade: number;
  subject: string;
  contentType: string;
  term?: number;
  year?: number;
  title?: string;
  skipImages?: boolean;
  skipQa?: boolean;
}

export interface UploadResponse {
  id: string;
  storagePath: string;
  pipelineStep: PipelineStep;
  message: string;
}

export interface RetryOptions {
  skipImages?: boolean;
  skipQa?: boolean;
}

export interface RetryResponse {
  id: string;
  pipelineStep: PipelineStep;
  message: string;
}

// ─── File constraints (shared with UI) ───────────────────────────────────────

export const ACCEPTED_EXTENSIONS = '.pdf';
export const MAX_FILE_SIZE_MB = 50;

// ─── Upload ───────────────────────────────────────────────────────────────────

// POST /admin/upload  (multipart/form-data)
export async function ingestDocument(
  file: File,
  metadata: UploadMetadata,
): Promise<UploadResponse> {
  const form = new FormData();
  form.append('file', file);
  form.append('grade', String(metadata.grade));
  form.append('subject', metadata.subject);
  form.append('contentType', metadata.contentType);
  if (metadata.term !== undefined) form.append('term', String(metadata.term));
  if (metadata.year !== undefined) form.append('year', String(metadata.year));
  if (metadata.title) form.append('title', metadata.title);
  if (metadata.skipImages !== undefined) form.append('skipImages', String(metadata.skipImages));
  if (metadata.skipQa !== undefined) form.append('skipQa', String(metadata.skipQa));

  const { data } = await api.post<UploadResponse>('/admin/upload', form);
  return data;
}

// POST /admin/documents/:id/retry
export async function retryDocument(
  documentId: string,
  opts: RetryOptions = {},
): Promise<RetryResponse> {
  const { data } = await api.post<RetryResponse>(`/admin/documents/${documentId}/retry`, opts);
  return data;
}
