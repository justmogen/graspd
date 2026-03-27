import api from '@/lib/api-client';
import type {
  DeleteResponse,
  DocumentDetail,
  ListDocumentsParams,
  ListDocumentsResponse,
  RetryOptions,
  RetryResponse,
  UploadMetadata,
  UploadResponse,
} from '../types/upload-contracts';

export async function ingestDocument(
  file: File,
  metadata: UploadMetadata,
): Promise<UploadResponse> {
  if (!metadata.subjectId || !metadata.topicId) {
    throw new Error('Upload requires subjectId and topicId. Update the upload form to taxonomy IDs.');
  }

  const form = new FormData();
  form.append('file', file);
  form.append('grade', String(metadata.grade));
  form.append('subjectId', metadata.subjectId);
  form.append('topicId', metadata.topicId);
  form.append('contentType', metadata.contentType);
  if (metadata.title) form.append('title', metadata.title);
  if (metadata.skipQa !== undefined) form.append('skipQa', String(metadata.skipQa));

  const { data } = await api.post<UploadResponse>('/admin/upload', form, {
    headers: { 'Content-Type': undefined },
  });
  return data;
}

export async function listDocuments(
  params: ListDocumentsParams = {},
): Promise<ListDocumentsResponse> {
  const { data } = await api.get<ListDocumentsResponse>('/admin/documents', { params });
  return data;
}

export async function getDocument(id: string): Promise<DocumentDetail> {
  const { data } = await api.get<DocumentDetail>(`/admin/documents/${id}`);
  return data;
}

export async function retryDocument(
  documentId: string,
  opts: RetryOptions = {},
): Promise<RetryResponse> {
  const { data } = await api.post<RetryResponse>(`/admin/documents/${documentId}/retry`, opts);
  return data;
}

export async function deleteDocument(id: string): Promise<DeleteResponse> {
  const { data } = await api.delete<DeleteResponse>(`/admin/documents/${id}`);
  return data;
}
