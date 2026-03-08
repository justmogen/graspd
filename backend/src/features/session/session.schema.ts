/**
 * session.schema.ts — Zod validation for /api/sessions endpoints.
 *
 * Grade is intentionally excluded from CreateSessionSchema.
 * It is fetched server-side from the student profile so the client
 * can never spoof a grade different from their onboarding value.
 */

import { z } from 'zod';

// All valid subjects (mirrors the DB enum in schema.ts)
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

// ─── POST /api/sessions ──────────────────────────────────────────────────────

export const CreateSessionSchema = z.object({
  mode: z.enum(['deep_dive', 'quickfire']),
  subject: z.enum(VALID_SUBJECTS),
  // grade is derived server-side from req.auth userId → student profile
});

// ─── PATCH /api/sessions/:id ─────────────────────────────────────────────────

export const UpdateSessionSchema = z
  .object({
    title: z.string().min(1).max(200).trim().optional(),
    ended: z.boolean().optional(), // true → endedAt = now()
    activeSubStrandId: z.string().max(200).nullable().optional(),
    activeSubStrandLabel: z.string().max(300).nullable().optional(),
  })
  .refine((d) => Object.keys(d).length > 0, {
    message: 'At least one field must be provided.',
  });

// ─── GET /api/sessions (query params) ────────────────────────────────────────

export const ListSessionsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.string().uuid().optional(), // ID of last item in previous page
});

// ─── Inferred types ───────────────────────────────────────────────────────────

export type CreateSessionInput = z.infer<typeof CreateSessionSchema>;
export type UpdateSessionInput = z.infer<typeof UpdateSessionSchema>;
export type ListSessionsQuery = z.infer<typeof ListSessionsQuerySchema>;
