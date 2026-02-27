/**
 * admin.schema.ts — Zod validators & derived types for the admin feature.
 *
 * Co-located with the feature so future devs find types next to usage.
 * Mirrors DB enums from db/schema.ts for HTTP-boundary validation.
 */

import { z } from 'zod';

// ─── Shared enum schemas (re-usable across features) ─────────────────────────

export const SubjectSchema = z.enum([
  'mathematics', 'english', 'kiswahili', 'integrated_science',
  'social_studies', 'agriculture_and_nutrition', 'creative_arts_and_sports',
  'pre_technical_studies', 'cre', 'ire', 'hre', 'general',
]);

export const ContentTypeSchema = z.enum([
  'curriculum_design', 'notes', 'scheme_of_work',
  'lesson_plan', 'knec_exam', 'knec_scoring_guide',
]);

export const PipelineStepSchema = z.enum([
  'uploading', 'queued', 'parsing', 'chunked',
  'captioning', 'embedding', 'qa_generating', 'done', 'failed',
]);

// ─── Coerce-boolean helper (form fields arrive as strings) ───────────────────

const coerceBool = z
  .union([z.literal('true'), z.literal('false'), z.boolean()])
  .transform((v) => v === true || v === 'true')
  .optional()
  .default(false);

// ─── Upload ──────────────────────────────────────────────────────────────────

export const UploadBodySchema = z.object({
  grade:       z.coerce.number().int().min(4).max(10),
  subject:     SubjectSchema,
  contentType: ContentTypeSchema,
  term:        z.coerce.number().int().min(1).max(3).optional(),
  year:        z.coerce.number().int().min(2020).max(2030).optional(),
  title:       z.string().min(1).max(300).optional(),
  skipImages:  coerceBool.default(true),   // images skipped by default
  skipQa:      coerceBool,
});

// ─── List query ──────────────────────────────────────────────────────────────

export const ListDocumentsQuerySchema = z.object({
  grade:        z.coerce.number().int().min(4).max(10).optional(),
  subject:      SubjectSchema.optional(),
  contentType:  ContentTypeSchema.optional(),
  parseStatus:  z.enum(['pending', 'parsed', 'failed']).optional(),
  embedStatus:  z.enum(['pending', 'embedded', 'failed']).optional(),
  pipelineStep: PipelineStepSchema.optional(),
  limit:        z.coerce.number().int().min(1).max(200).optional().default(50),
  offset:       z.coerce.number().int().min(0).optional().default(0),
});

// ─── Retry body ──────────────────────────────────────────────────────────────

export const RetryBodySchema = z.object({
  skipImages: coerceBool.default(true),   // images skipped by default
  skipQa:     coerceBool,
});

// ─── Derived types ───────────────────────────────────────────────────────────

export type Subject = z.infer<typeof SubjectSchema>;
export type ContentType = z.infer<typeof ContentTypeSchema>;
export type UploadBody = z.infer<typeof UploadBodySchema>;
export type ListDocumentsQuery = z.infer<typeof ListDocumentsQuerySchema>;
export type RetryBody = z.infer<typeof RetryBodySchema>;
