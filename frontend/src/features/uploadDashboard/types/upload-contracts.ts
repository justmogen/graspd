export const PIPELINE_STEPS = [
  'uploading',
  'queued',
  'parsing',
  'chunked',
  'embedding',
  'qa_generating',
  'done',
  'failed',
] as const;

export type PipelineStep = (typeof PIPELINE_STEPS)[number];

export const CONTENT_TYPES = [
  'curriculum_design',
  'notes',
  'scheme_of_work',
  'lesson_plan',
  'knec_exam',
  'knec_scoring_guide',
] as const;

export type ContentType = (typeof CONTENT_TYPES)[number];

export type DocumentStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface Document {
  id: string;
  filePath: string;
  fileHash: string;
  grade: number;
  subjectId: string;
  topicId: string;
  contentType: ContentType;
  title: string | null;
  storagePath: string | null;
  fileSizeBytes: number | null;
  pipelineStep: PipelineStep;
  chunkCount: number | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Subject {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Topic {
  id: string;
  subjectId: string;
  grade: number;
  name: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentDetail extends Document {
  subject?: Subject;
  topic?: Topic;
}

export interface DerivedSubtopic {
  id: string;
  topicId: string;
  name: string;
  normalizedLabel: string;
  createdAt: string;
}

export interface UploadMetadata {
  grade: number;
  subjectId: string;
  contentType: ContentType;
  topicId: string;
  title?: string;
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
  subjectId?: string;
  topicId?: string;
  contentType?: ContentType;
  pipelineStep?: PipelineStep;
  limit?: number;
  cursor?: string;
}

export interface ListDocumentsResponse {
  documents: Document[];
  count: number;
  totalBytes: number;
  nextCursor: string | null;
}

export interface RetryOptions {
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

export interface CreateSubjectBody {
  name: string;
  slug: string;
  sortOrder?: number;
}

export interface UpdateSubjectBody {
  name?: string;
  slug?: string;
  isActive?: boolean;
  sortOrder?: number;
}

export interface CreateTopicBody {
  subjectId: string;
  grade: number;
  name: string;
  sortOrder?: number;
}

export interface ListTopicsParams {
  subjectId?: string;
  grade?: number;
  includeInactive?: boolean;
}

export interface UpdateTopicBody {
  name?: string;
  isActive?: boolean;
  sortOrder?: number;
}

export const ACCEPTED_EXTENSIONS = '.pdf';
export const MAX_FILE_SIZE_MB = 50;
