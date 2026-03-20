/**
 * admin.schema.ts — Zod validators & derived types for the admin feature.
 *
 * Co-located with the feature so future devs find types next to usage.
 * Mirrors DB enums from db/schema.ts for HTTP-boundary validation.
 */

import { z } from 'zod';

// ─── Shared enum schemas (re-usable across features) ─────────────────────────

export const ContentTypeSchema = z.enum([
  'curriculum_design',
  'notes',
  'scheme_of_work',
  'lesson_plan',
  'knec_exam',
  'knec_scoring_guide',
]);

export const PipelineStepSchema = z.enum([
  'uploading',
  'queued',
  'parsing',
  'chunked',
  'embedding',
  'qa_generating',
  'done',
  'failed',
]);

// ─── Coerce-boolean helper (form fields arrive as strings) ───────────────────

const coerceBool = z
  .union([z.literal('true'), z.literal('false'), z.boolean()])
  .transform((v) => v === true || v === 'true')
  .optional()
  .default(false);

// ─── Upload ──────────────────────────────────────────────────────────────────

export const UploadBodySchema = z.object({
  grade: z.coerce.number().int().min(4).max(10),
  subjectId: z.string().uuid(),
  topicId: z.string().uuid(),
  contentType: ContentTypeSchema,
  title: z.string().min(1).max(300).optional(),
  skipQa: coerceBool,
});

// ─── List query ──────────────────────────────────────────────────────────────

export const ListDocumentsQuerySchema = z.object({
  grade: z.coerce.number().int().min(4).max(10).optional(),
  subjectId: z.string().uuid().optional(),
  topicId: z.string().uuid().optional(),
  contentType: ContentTypeSchema.optional(),
  pipelineStep: PipelineStepSchema.optional(),
  limit: z.coerce.number().int().min(1).max(200).optional().default(50),
  cursor: z.string().uuid().optional(),
});

// ─── Retry body ──────────────────────────────────────────────────────────────

export const RetryBodySchema = z.object({
  skipQa: coerceBool,
});

// ─── Admin taxonomy management ─────────────────────────────────────────────

export const CreateSubjectBodySchema = z.object({
  name: z.string().min(2).max(120),
  slug: z
    .string()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/),
  sortOrder: z.coerce.number().int().min(0).max(10_000).optional(),
});

export const UpdateSubjectBodySchema = z.object({
  name: z.string().min(2).max(120).optional(),
  slug: z
    .string()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.coerce.number().int().min(0).max(10_000).optional(),
});

export const CreateTopicBodySchema = z.object({
  subjectId: z.string().uuid(),
  grade: z.coerce.number().int().min(4).max(10),
  name: z.string().min(2).max(200),
  sortOrder: z.coerce.number().int().min(0).max(10_000).optional(),
});

export const UpdateTopicBodySchema = z.object({
  name: z.string().min(2).max(200).optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.coerce.number().int().min(0).max(10_000).optional(),
});

export const ListTopicsQuerySchema = z.object({
  subjectId: z.string().uuid().optional(),
  grade: z.coerce.number().int().min(4).max(10).optional(),
  includeInactive: coerceBool,
});

// ─── Derived types ───────────────────────────────────────────────────────────

export type ContentType = z.infer<typeof ContentTypeSchema>;
export type UploadBody = z.infer<typeof UploadBodySchema>;
export type ListDocumentsQuery = z.infer<typeof ListDocumentsQuerySchema>;
export type RetryBody = z.infer<typeof RetryBodySchema>;
export type CreateSubjectBody = z.infer<typeof CreateSubjectBodySchema>;
export type UpdateSubjectBody = z.infer<typeof UpdateSubjectBodySchema>;
export type CreateTopicBody = z.infer<typeof CreateTopicBodySchema>;
export type UpdateTopicBody = z.infer<typeof UpdateTopicBodySchema>;
export type ListTopicsQuery = z.infer<typeof ListTopicsQuerySchema>;

type ParseResult<T> = { success: true; data: T } | { success: false };

export function parseCreateSubjectBody(input: unknown): ParseResult<CreateSubjectBody> {
  const parsed = CreateSubjectBodySchema.safeParse(input);
  if (!parsed.success) return { success: false };
  return { success: true, data: parsed.data };
}

export function parseUpdateSubjectBody(input: unknown): ParseResult<UpdateSubjectBody> {
  const parsed = UpdateSubjectBodySchema.safeParse(input);
  if (!parsed.success) return { success: false };
  return { success: true, data: parsed.data };
}

export function parseCreateTopicBody(input: unknown): ParseResult<CreateTopicBody> {
  const parsed = CreateTopicBodySchema.safeParse(input);
  if (!parsed.success) return { success: false };
  return { success: true, data: parsed.data };
}

export function parseUpdateTopicBody(input: unknown): ParseResult<UpdateTopicBody> {
  const parsed = UpdateTopicBodySchema.safeParse(input);
  if (!parsed.success) return { success: false };
  return { success: true, data: parsed.data };
}

export function parseListTopicsQuery(input: unknown): ParseResult<ListTopicsQuery> {
  const parsed = ListTopicsQuerySchema.safeParse(input);
  if (!parsed.success) return { success: false };
  return { success: true, data: parsed.data };
}

export function parseUploadBody(input: unknown): ParseResult<UploadBody> {
  const parsed = UploadBodySchema.safeParse(input);
  if (!parsed.success) return { success: false };
  return { success: true, data: parsed.data };
}

export function parseListDocumentsQuery(input: unknown): ParseResult<ListDocumentsQuery> {
  const parsed = ListDocumentsQuerySchema.safeParse(input);
  if (!parsed.success) return { success: false };
  return { success: true, data: parsed.data };
}

export function parseRetryBody(input: unknown): ParseResult<RetryBody> {
  const parsed = RetryBodySchema.safeParse(input);
  if (!parsed.success) return { success: false };
  return { success: true, data: parsed.data };
}
