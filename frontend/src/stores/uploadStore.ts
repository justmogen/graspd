/**
 * uploadStore.ts — Frontend service that talks to the backend admin API.
 *
 * All uploads go through `POST /api/admin/upload` which handles:
 *   Storage upload → DB insert → AI pipeline kick-off.
 *
 * Retry calls `POST /api/admin/documents/:id/retry`.
 */
import { postForm, post } from '../lib/api-client';
import type { GradeValue, SubjectValue, ContentTypeValue } from '../features/uploadDashboard/constants';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface UploadMetadata {
  grade: GradeValue;
  subject: SubjectValue;
  contentType: ContentTypeValue;
  term?: number;
  year?: number;
  title?: string;
  skipImages?: boolean;
  skipQa?: boolean;
}

export interface UploadResponse {
  id: string;
  storagePath: string;
  pipelineStep: string;
  message: string;
}

export interface RetryOptions {
  skipImages?: boolean;
  skipQa?: boolean;
}

export interface RetryResponse {
  id: string;
  pipelineStep: string;
  message: string;
}

// ─── Accepted file constraints ────────────────────────────────────────────────

export const ACCEPTED_EXTENSIONS = '.pdf';
export const MAX_FILE_SIZE_MB = 50;

// ─── Service ──────────────────────────────────────────────────────────────────

export const DocumentService = {
  /**
   * Upload a file + metadata to the backend.
   * `POST /api/admin/upload` (multipart/form-data)
   */
  async ingestDocument(file: File, metadata: UploadMetadata): Promise<UploadResponse> {
    const form = new FormData();
    form.append('file', file);
    form.append('grade', String(metadata.grade));
    form.append('subject', metadata.subject);
    form.append('contentType', metadata.contentType);
    if (metadata.term !== undefined)  form.append('term', String(metadata.term));
    if (metadata.year !== undefined)  form.append('year', String(metadata.year));
    if (metadata.title)               form.append('title', metadata.title);
    if (metadata.skipImages !== undefined) form.append('skipImages', String(metadata.skipImages));
    if (metadata.skipQa !== undefined)     form.append('skipQa', String(metadata.skipQa));

    return postForm<UploadResponse>('/api/admin/upload', form);
  },

  /**
   * Retry ingestion for an existing document.
   * `POST /api/admin/documents/:id/retry`
   */
  async retryDocument(documentId: string, opts: RetryOptions = {}): Promise<RetryResponse> {
    return post<RetryResponse>(`/api/admin/documents/${documentId}/retry`, opts);
  },
};
