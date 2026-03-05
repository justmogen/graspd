/**
 * upload.api.ts — Typed API functions for the upload dashboard.
 *
 * Mirrors every route in backend/src/features/admin/admin.routes.ts:
 *   POST   /admin/upload                → ingestDocument
 *   GET    /admin/documents             → listDocuments
 *   GET    /admin/documents/:id         → getDocument
 *   POST   /admin/documents/:id/retry   → retryDocument
 *   DELETE /admin/documents/:id         → deleteDocument
 *
 * All functions return the unwrapped data payload.
 * Consumed by TanStack Query hooks in ../hooks/
 */

import api from '@/lib/api-client';

// ─── Enums (mirror backend admin.schema.ts) ───────────────────────────────────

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

export type ParseStatus = 'pending' | 'parsed' | 'failed';
export type EmbedStatus = 'pending' | 'embedded' | 'failed';

/** Simplified display status derived from PipelineStep for UI components. */
export type DocumentStatus = 'pending' | 'processing' | 'completed' | 'failed';

// ─── Document (mirrors curriculumDocuments DB row) ────────────────────────────

export interface Document {
  id: string;
  filePath: string;
  fileHash: string;
  grade: number;
  subject: string;
  contentType: string;
  term: number | null;
  year: number | null;
  title: string | null;
  storagePath: string | null;
  parseStatus: ParseStatus;
  embedStatus: EmbedStatus;
  pipelineStep: PipelineStep;
  chunkCount: number | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

// ─── Request / Response shapes ────────────────────────────────────────────────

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

export interface ListDocumentsParams {
  grade?: number;
  subject?: string;
  contentType?: string;
  parseStatus?: ParseStatus;
  embedStatus?: EmbedStatus;
  pipelineStep?: PipelineStep;
  limit?: number;
  offset?: number;
}

export interface ListDocumentsResponse {
  documents: Document[];
  count: number;
  offset: number;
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

export interface DeleteResponse {
  id: string;
  message: string;
}

// ─── File constraints (shared with FileDropzone) ──────────────────────────────

export const ACCEPTED_EXTENSIONS = '.pdf';
export const MAX_FILE_SIZE_MB = 50;

// ─── POST /admin/upload ───────────────────────────────────────────────────────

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

  const { data } = await api.post<UploadResponse>('/admin/upload', form, {
    // Unset the axios default 'application/json' so the browser can inject
    // the correct 'multipart/form-data; boundary=...' header automatically.
    headers: { 'Content-Type': undefined },
  });
  return data;
}

// ─── GET /admin/documents ─────────────────────────────────────────────────────

export async function listDocuments(
  params: ListDocumentsParams = {},
): Promise<ListDocumentsResponse> {
  const { data } = await api.get<ListDocumentsResponse>('/admin/documents', { params });
  return data;
}

// ─── GET /admin/documents/:id ─────────────────────────────────────────────────

export async function getDocument(id: string): Promise<Document> {
  const { data } = await api.get<Document>(`/admin/documents/${id}`);
  return data;
}

// ─── POST /admin/documents/:id/retry ─────────────────────────────────────────

export async function retryDocument(
  documentId: string,
  opts: RetryOptions = {},
): Promise<RetryResponse> {
  const { data } = await api.post<RetryResponse>(`/admin/documents/${documentId}/retry`, opts);
  return data;
}

// ─── DELETE /admin/documents/:id ─────────────────────────────────────────────

export async function deleteDocument(id: string): Promise<DeleteResponse> {
  const { data } = await api.delete<DeleteResponse>(`/admin/documents/${id}`);
  return data;
}
