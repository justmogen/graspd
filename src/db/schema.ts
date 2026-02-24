import {
  pgTable, uuid, text, integer, timestamp, pgEnum, boolean, index, jsonb,
} from 'drizzle-orm/pg-core';
import { vector } from 'drizzle-orm/pg-core';

export const parseStatusEnum = pgEnum('parse_status', ['pending', 'parsed', 'failed']);
export const embedStatusEnum = pgEnum('embed_status', ['pending', 'embedded', 'failed']);

/**
 * Fine-grained pipeline step tracking for the admin dashboard.
 * Shows exactly WHERE a document is in the multi-stage pipeline.
 */
export const pipelineStepEnum = pgEnum('pipeline_step', [
  'uploading',      // file being uploaded to Supabase Storage
  'queued',         // waiting to be picked up by the pipeline
  'parsing',        // Docling converting PDF → Markdown
  'chunked',        // text split into semantic chunks
  'captioning',     // VLM captioning extracted images
  'embedding',      // Cohere embedding chunks → pgvector
  'qa_generating',  // LLM generating synthetic QA pairs
  'done',           // all stages complete
  'failed',         // terminal failure
]);

/**
 * Distinguishes text-only chunks from image-derived chunks.
 * Image chunks store a VLM-generated caption in `chunkText` and the raw
 * image bytes in a linked `curriculum_images` row.
 */
export const chunkTypeEnum = pgEnum('chunk_type', ['text', 'image', 'table']);

/**
 * Maps directly to the folder structure inside graspd_curriculumn_rag/.
 * Folder-to-enum map:
 *   notes/subjects/           → 'notes'
 *   schemes_of_work/          → 'scheme_of_work'
 *   lesson_plans/             → 'lesson_plan'
 *   knec_exams_and_scoring-guide_YYYY/  → 'knec_exam' | 'knec_scoring_guide'
 *   curriculum_designs/       → 'curriculum_design'  (KICD official designs e.g. grade5_agri.pdf)
 */
export const contentTypeEnum = pgEnum('content_type', [
  'curriculum_design',   // KICD official strand/sub-strand designs
  'notes',               // teacher/student revision notes
  'scheme_of_work',      // term-by-term pacing guides
  'lesson_plan',         // individual lesson plans
  'knec_exam',           // KNEC past paper questions
  'knec_scoring_guide',  // KNEC marking/rubric guides
]);

/**
 * All CBC subjects across Primary and Junior School.
 * Normalised from varied folder naming conventions.
 */
export const subjectEnum = pgEnum('subject', [
  'mathematics',
  'english',
  'kiswahili',
  'integrated_science',
  'social_studies',
  'agriculture_and_nutrition',
  'creative_arts_and_sports',
  'pre_technical_studies',
  'cre',     // Christian Religious Education
  'ire',     // Islamic Religious Education
  'hre',     // Hindu Religious Education
  'general', // Cross-subject: SBA portfolios, grade rubrics, general KNEC docs
]);

// ─────────────────────────────────────────────────────────────────────────────
// CURRICULUM DOCUMENTS
// One row per PDF file — either uploaded via admin routes or ingested from disk.
// Metadata is provided at upload time (grade, subject, contentType, etc.).
// ─────────────────────────────────────────────────────────────────────────────

export const curriculumDocuments = pgTable('curriculum_documents', {
  id:           uuid('id').primaryKey().defaultRandom(),

  // Source tracking
  filePath:     text('file_path').notNull().unique(),   // relative path from project root
  fileHash:     text('file_hash').notNull(),            // SHA-256, used to skip re-ingestion

  // Curriculum metadata — all derived automatically by pathParser.ts
  grade:        integer('grade').notNull(),             // 4 | 5 | 6 | 7 | 8 | 9 | 10
  subject:      subjectEnum('subject').notNull(),
  contentType:  contentTypeEnum('content_type').notNull(),
  term:         integer('term'),                        // 1 | 2 | 3 — null if not applicable
  year:         integer('year'),                        // e.g. 2024 for KNEC exams
  title:        text('title'),                          // human-readable, parsed from filename

  // Storage — set when uploaded via admin UI (null for local-disk ingest)
  storagePath:  text('storage_path'),               // Supabase Storage path in 'curriculum-pdfs' bucket

  // Pipeline state
  parseStatus:  parseStatusEnum('parse_status').notNull().default('pending'),
  embedStatus:  embedStatusEnum('embed_status').notNull().default('pending'),
  pipelineStep: pipelineStepEnum('pipeline_step').notNull().default('queued'),
  chunkCount:   integer('chunk_count'),
  errorMessage: text('error_message'),

  createdAt:    timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt:    timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index('idx_curriculum_documents_grade_subject').on(t.grade, t.subject),
  index('idx_curriculum_documents_content_type').on(t.contentType),
]);

// ─────────────────────────────────────────────────────────────────────────────
// CURRICULUM CHUNKS
// Each document is split into semantic chunks after PDF → Markdown parsing.
// The embedding column is used for pgvector ANN search.
//
// Retrieval filter hierarchy (fastest → most selective):
//   grade  →  subject  →  content_type  →  cosine similarity on embedding
// ─────────────────────────────────────────────────────────────────────────────

export const curriculumChunks = pgTable('curriculum_chunks', {
  id:             uuid('id').primaryKey().defaultRandom(),
  documentId:     uuid('document_id').notNull()
                    .references(() => curriculumDocuments.id, { onDelete: 'cascade' }),

  // Denormalised for fast WHERE filtering without joins on every RAG query
  grade:          integer('grade').notNull(),
  subject:        subjectEnum('subject').notNull(),
  contentType:    contentTypeEnum('content_type').notNull(),
  term:           integer('term'),
  year:           integer('year'),

  // Chunk content
  chunkIndex:     integer('chunk_index').notNull(),   // position within document
  chunkType:      chunkTypeEnum('chunk_type').notNull().default('text'),
  chunkText:      text('chunk_text').notNull(),       // For image chunks: VLM-generated caption
  tokenCount:     integer('token_count'),

  // Structural metadata parsed from Markdown headers (Docling preserves these)
  sectionHeading: text('section_heading'),    // e.g. "2.3 Preservation of Cereals and Pulses"
  strand:         text('strand'),             // e.g. "Food Production Processes"
  subStrand:      text('sub_strand'),         // e.g. "Preservation of Cereals and Pulses"

  // Image reference: links to curriculum_images if chunkType === 'image'
  imageId:        uuid('image_id'),           // FK to curriculum_images (nullable)

  // pgvector: 1024-dim from Cohere embed-multilingual-v3.0
  // For text chunks: embedding of chunkText
  // For image chunks: embedding of VLM caption (makes images text-searchable)
  embedding:      vector('embedding', { dimensions: 1024 }),

  createdAt:      timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  // Composite index used by every RAG retrieval query
  index('idx_curriculum_chunks_grade_subject_type').on(t.grade, t.subject, t.contentType),
  index('idx_curriculum_chunks_document').on(t.documentId),
  // HNSW index for pgvector cosine similarity (created via raw SQL in migration)
  // CREATE INDEX idx_chunks_embedding ON curriculum_chunks USING hnsw (embedding vector_cosine_ops);
]);

// ─────────────────────────────────────────────────────────────────────────────
// SYNTHETIC QA PAIRS
// AI-generated question/answer pairs derived from curriculum chunks.
// Used for: assessment generation, fine-tuning data, student practice drills.
// ─────────────────────────────────────────────────────────────────────────────

export const syntheticQaPairs = pgTable('synthetic_qa_pairs', {
  id:             uuid('id').primaryKey().defaultRandom(),
  chunkId:        uuid('chunk_id').notNull()
                    .references(() => curriculumChunks.id, { onDelete: 'cascade' }),

  // Denormalised for fast per-student drill queries
  grade:          integer('grade').notNull(),
  subject:        subjectEnum('subject').notNull(),
  contentType:    contentTypeEnum('content_type').notNull(),
  strand:         text('strand'),
  subStrand:      text('sub_strand'),

  // The question and its ideal answer (both AI-generated, NEVER copied from textbooks)
  question:       text('question').notNull(),
  idealAnswer:    text('ideal_answer').notNull(),

  // Bloom's Taxonomy level for adaptive difficulty routing
  // 1=Remember, 2=Understand, 3=Apply, 4=Analyze, 5=Evaluate, 6=Create
  bloomsLevel:    integer('blooms_level').notNull().default(2),

  isVerified:     boolean('is_verified').notNull().default(false), // human-reviewed flag

  // Embedding of the question text — used for similar-question deduplication
  questionEmbedding: vector('question_embedding', { dimensions: 1024 }),

  createdAt:      timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index('idx_qa_grade_subject').on(t.grade, t.subject),
  index('idx_qa_strand').on(t.strand, t.subStrand),
]);

// ─────────────────────────────────────────────────────────────────────────────
// CURRICULUM IMAGES
// Stores images extracted from PDFs by Docling.
// Each image is captioned by a VLM (GPT-4o-mini vision) and the caption is
// stored as the `chunkText` in a linked `curriculum_chunks` row.
//
// Storage strategy:
//   - `storagePath` points to Supabase Storage (bucket: curriculum-images)
//   - `base64Thumb` stores a small base64-encoded thumbnail for inline display
//   - The original full-resolution image is in Supabase Storage only
//
// Relationship: curriculum_chunks.imageId → curriculum_images.id
// ─────────────────────────────────────────────────────────────────────────────

export const curriculumImages = pgTable('curriculum_images', {
  id:             uuid('id').primaryKey().defaultRandom(),
  documentId:     uuid('document_id').notNull()
                    .references(() => curriculumDocuments.id, { onDelete: 'cascade' }),

  // Where inside the PDF this image was found
  pageNumber:     integer('page_number'),
  imageIndex:     integer('image_index').notNull(),    // position within page

  // Storage
  storagePath:    text('storage_path'),                // Supabase Storage path
  mimeType:       text('mime_type').notNull().default('image/png'),
  widthPx:        integer('width_px'),
  heightPx:       integer('height_px'),
  fileSizeBytes:  integer('file_size_bytes'),

  // VLM-generated caption (this same text goes into the linked chunk's chunkText)
  caption:        text('caption').notNull(),
  // Structured tags for image search filtering
  tags:           jsonb('tags').$type<string[]>(),     // e.g. ["soil erosion", "diagram", "grade 7"]

  createdAt:      timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index('idx_images_document').on(t.documentId),
]);