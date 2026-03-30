import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  timestamp,
  pgEnum,
  boolean,
  index,
  check,
  vector,
  numeric,
  jsonb,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

/**
 * Fine-grained pipeline step tracking for the admin dashboard.
 * Shows exactly WHERE a document is in the multi-stage pipeline.
 */
export const pipelineStepEnum = pgEnum('pipeline_step', [
  'uploading', // file being uploaded to Supabase Storage
  'queued', // waiting to be picked up by the pipeline
  'parsing', // LlamaParse converting PDF → Markdown
  'chunked', // text split into semantic chunks
  'embedding', // Cohere embedding chunks → pgvector
  'qa_generating', // LLM generating synthetic QA pairs
  'done', // all stages complete
  'failed', // terminal failure
]);

/** Distinguishes plain text chunks from parsed table chunks. */
export const chunkTypeEnum = pgEnum('chunk_type', ['text', 'table']);

export const contentTypeEnum = pgEnum('content_type', [
  'curriculum_design',
  'notes',
  'scheme_of_work',
  'lesson_plan',
  'knec_exam',
  'knec_scoring_guide',
]);

// Admin-controlled global subject catalog.
export const curriculumSubjects = pgTable(
  'curriculum_subjects',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: text('slug').notNull().unique(),
    name: text('name').notNull(),
    isActive: boolean('is_active').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('idx_curriculum_subjects_active').on(t.isActive, t.sortOrder)],
).enableRLS();

// Admin-controlled global topics by subject + grade.
export const curriculumTopics = pgTable(
  'curriculum_topics',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    subjectId: uuid('subject_id')
      .notNull()
      .references(() => curriculumSubjects.id, { onDelete: 'restrict' }),
    grade: integer('grade').notNull(),
    name: text('name').notNull(),
    isActive: boolean('is_active').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_curriculum_topics_subject_grade').on(t.subjectId, t.grade),
    index('idx_curriculum_topics_active').on(t.isActive, t.sortOrder),
  ],
).enableRLS();

// Metadata is provided at upload time (grade, subject, contentType, etc.).
export const curriculumDocuments = pgTable(
  'curriculum_documents',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    // Source tracking
    filePath: text('file_path').notNull().unique(), // relative path from project root
    fileHash: text('file_hash').notNull(), // SHA-256, used to skip re-ingestion
    // Curriculum metadata — all derived automatically by pathParser.ts
    grade: integer('grade').notNull(),
    subjectId: uuid('subject_id')
      .notNull()
      .references(() => curriculumSubjects.id, { onDelete: 'restrict' }),
    topicId: uuid('topic_id')
      .notNull()
      .references(() => curriculumTopics.id, { onDelete: 'restrict' }),
    contentType: contentTypeEnum('content_type').notNull(),
    title: text('title'), // human-readable, parsed from filename

    // Storage — set when uploaded via admin UI (null for local-disk ingest)
    storagePath: text('storage_path'), // Supabase Storage path in 'curriculum-pdfs' bucket
    fileSizeBytes: integer('file_size_bytes'),

    // Pipeline state
    pipelineStep: pipelineStepEnum('pipeline_step').notNull().default('queued'),
    chunkCount: integer('chunk_count'),
    errorMessage: text('error_message'),

    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_curriculum_documents_grade_subject_topic').on(t.grade, t.subjectId, t.topicId),
    index('idx_curriculum_documents_content_type').on(t.contentType),
  ],
).enableRLS();

// Each document is split into semantic chunks after PDF → Markdown parsing.
// The embedding column is used for pgvector ANN search.
// Retrieval filter hierarchy (fastest → most selective):
//   grade  →  subject_id  →  topic_id  →  content_type  →  cosine similarity on embedding

export const curriculumChunks = pgTable(
  'curriculum_chunks',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    documentId: uuid('document_id')
      .notNull()
      .references(() => curriculumDocuments.id, { onDelete: 'cascade' }),

    // Denormalised for fast WHERE filtering without joins on every RAG query
    grade: integer('grade').notNull(),
    subjectId: uuid('subject_id')
      .notNull()
      .references(() => curriculumSubjects.id, { onDelete: 'restrict' }),
    topicId: uuid('topic_id')
      .notNull()
      .references(() => curriculumTopics.id, { onDelete: 'restrict' }),
    contentType: contentTypeEnum('content_type').notNull(),

    // Chunk content
    chunkIndex: integer('chunk_index').notNull(), // position within document
    chunkType: chunkTypeEnum('chunk_type').notNull().default('text'),
    chunkText: text('chunk_text').notNull(),
    tokenCount: integer('token_count'),

    // pgvector: 1024-dim from Cohere embed-v4.0
    embedding: vector('embedding', { dimensions: 1024 }),

    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_curriculum_chunks_grade_subject_topic_type').on(
      t.grade,
      t.subjectId,
      t.topicId,
      t.contentType,
    ),
    index('idx_curriculum_chunks_topic').on(t.topicId),
    index('idx_curriculum_chunks_document').on(t.documentId),
    // HNSW and FTS indexes are managed by custom migration 0002 (pgvector-specific ops).
  ],
).enableRLS();

// AI-generated question/answer pairs derived from curriculum chunks.
// Used for: assessment generation, fine-tuning data, student practice drills.
export const syntheticQaPairs = pgTable(
  'synthetic_qa_pairs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    chunkId: uuid('chunk_id')
      .notNull()
      .references(() => curriculumChunks.id, { onDelete: 'cascade' }),

    // Denormalised for fast per-student drill queries
    grade: integer('grade').notNull(),
    subjectId: uuid('subject_id')
      .notNull()
      .references(() => curriculumSubjects.id, { onDelete: 'restrict' }),
    topicId: uuid('topic_id')
      .notNull()
      .references(() => curriculumTopics.id, { onDelete: 'restrict' }),
    contentType: contentTypeEnum('content_type').notNull(),

    // The question and its ideal answer (both AI-generated, NEVER copied from textbooks)
    question: text('question').notNull(),
    idealAnswer: text('ideal_answer').notNull(),

    // Bloom's Taxonomy level for adaptive difficulty routing
    // 1=Remember, 2=Understand, 3=Apply, 4=Analyze, 5=Evaluate, 6=Create
    bloomsLevel: integer('blooms_level').notNull().default(2),

    // Embedding of the question text — used for similar-question deduplication
    questionEmbedding: vector('question_embedding', { dimensions: 1024 }),

    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_qa_grade_subject_topic').on(t.grade, t.subjectId, t.topicId),
    check('chk_synthetic_qa_pairs_notes_only', sql`${t.contentType} = 'notes'`),
  ],
).enableRLS();

// ─── Billing ──────────────────────────────────────────────────────────────────

export const payments = pgTable('payments', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: text('user_id').notNull(),
  amount: numeric('amount').notNull(),
  status: text('status').notNull().default('PENDING'),
  reference: text('reference').notNull().unique(),
  invoiceId: text('invoice_id'),
  plan: text('plan').notNull(),
  phoneNumber: text('phone_number').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const subscriptions = pgTable('subscriptions', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: text('user_id').notNull(),
  plan: text('plan').notNull(),
  status: text('status').notNull().default('active'),
  startDate: timestamp('start_date', { withTimezone: true }),
  endDate: timestamp('end_date', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// ─── Rate Limits and Cache
export const rateLimits = pgTable(
  'rate_limits',
  {
    key: varchar('key', { length: 255 }).primaryKey(),
    hits: integer('hits').notNull().default(1),
    resetTstamp: timestamp('reset_tstamp', { withTimezone: true }).notNull(),
  },
  (table) => ({
    resetIdx: index('rate_limits_reset_idx').on(table.resetTstamp),
  })
);

export const keyValueCache = pgTable(
  'key_value_cache',
  {
    key: varchar('key', { length: 255 }).primaryKey(),
    value: jsonb('value'),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
  },
  (table) => ({
    expiresIdx: index('key_value_cache_expires_idx').on(table.expiresAt),
  })
);
