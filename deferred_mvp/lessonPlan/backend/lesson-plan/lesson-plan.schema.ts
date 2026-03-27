/**
 * lesson-plan.schema.ts — Zod validation schemas for /api/lesson-plans.
 */

import { z } from 'zod';

const VALID_SUBJECTS = [
  'mathematics',
  'english',
  'kiswahili',
  'integrated_science',
  'social_studies',
  'agriculture_and_nutrition',
  'creative_arts_and_sports',
  'pre_technical_studies',
  'cre',
  'ire',
  'hre',
  'general',
] as const;

const VALID_STATUSES = ['active', 'completed'] as const;
const VALID_PLAN_TYPES = ['tutoring', 'quickfire', 'exam', 'general'] as const;

// ─── Create ─────────────────────────────────────────────────────────

export const CreateLessonPlanSchema = z.object({
  title: z.string().min(1).max(300).trim(),
  subject: z.enum(VALID_SUBJECTS),
  grade: z.number().int().min(1).max(12),
  durationMinutes: z.number().int().min(1).max(480).default(40),
  resourcesNeeded: z.array(z.string().min(1).max(500).trim()).optional(),
  status: z.enum(VALID_STATUSES).default('active'),
  planType: z.enum(VALID_PLAN_TYPES).default('tutoring'),
  scheduledAt: z.string().optional().nullable(),
});

// ─── Update (partial, at least one field) ───────────────────────────

export const UpdateLessonPlanSchema = z
  .object({
    title: z.string().min(1).max(300).trim().optional(),
    subject: z.enum(VALID_SUBJECTS).optional(),
    grade: z.number().int().min(1).max(12).optional(),
    durationMinutes: z.number().int().min(1).max(480).optional(),
    resourcesNeeded: z.array(z.string().min(1).max(500).trim()).nullable().optional(),
    status: z.enum(VALID_STATUSES).optional(),
    planType: z.enum(VALID_PLAN_TYPES).optional(),
    scheduledAt: z.string().optional().nullable(),
  })
  .refine((d) => Object.keys(d).length > 0, {
    message: 'At least one field must be provided.',
  });

// ─── List query (cursor-based pagination) ───────────────────────────

export const ListLessonPlansQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(50),
  cursor: z.string().uuid().optional(),
  subject: z.enum(VALID_SUBJECTS).optional(),
  status: z.enum(VALID_STATUSES).optional(),
  grade: z.coerce.number().int().min(1).max(12).optional(),
});

// ─── Inferred types ─────────────────────────────────────────────────

export type CreateLessonPlanInput = z.infer<typeof CreateLessonPlanSchema>;
export type UpdateLessonPlanInput = z.infer<typeof UpdateLessonPlanSchema>;
export type ListLessonPlansQuery = z.infer<typeof ListLessonPlansQuerySchema>;
