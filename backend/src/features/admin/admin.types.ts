import type { curriculumDocuments } from '../../db/schema.ts';

export interface UploadBody {
  grade: number;
  subjectId: string;
  topicId: string;
  contentType:
    | 'curriculum_design'
    | 'notes'
    | 'scheme_of_work'
    | 'lesson_plan'
    | 'knec_exam'
    | 'knec_scoring_guide';
  title?: string | undefined;
  skipQa?: boolean | 'true' | 'false' | undefined;
}

export interface ListDocumentsQuery {
  grade?: number | undefined;
  subjectId?: string | undefined;
  topicId?: string | undefined;
  contentType?: UploadBody['contentType'] | undefined;
  pipelineStep?:
    | 'uploading'
    | 'queued'
    | 'parsing'
    | 'chunked'
    | 'embedding'
    | 'qa_generating'
    | 'done'
    | 'failed'
    | undefined;
  limit?: number | undefined;
  cursor?: string | undefined;
}

export interface ListDocumentsResult {
  documents: (typeof curriculumDocuments.$inferSelect)[];
  totalCount: number;
  totalBytes: number;
  nextCursor: string | null;
}

export interface RetryBody {
  skipQa?: boolean | 'true' | 'false' | undefined;
}

export interface CreateSubjectBody {
  name: string;
  slug: string;
  sortOrder?: number | undefined;
}

export interface UpdateSubjectBody {
  name?: string | undefined;
  slug?: string | undefined;
  isActive?: boolean | undefined;
  sortOrder?: number | undefined;
}

export interface CreateTopicBody {
  subjectId: string;
  grade: number;
  name: string;
  sortOrder?: number | undefined;
}

export interface UpdateTopicBody {
  name?: string | undefined;
  isActive?: boolean | undefined;
  sortOrder?: number | undefined;
}

export interface ListTopicsQuery {
  subjectId?: string | undefined;
  grade?: number | undefined;
  includeInactive?: boolean | 'true' | 'false' | undefined;
}

export interface UploadResult {
  id: string;
  storagePath: string;
}
