/**
 * Grade is intentionally excluded from CreateSessionSchema.
 * It is fetched server-side from the student profile so the client
 * can never spoof a grade different from their onboarding value.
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

export const CreateSessionSchema = z.object({
  mode: z.enum(['deep_dive', 'quickfire']),
  subject: z.enum(VALID_SUBJECTS),
  // grade is derived server-side from req.auth userId → student profile
  title: z.string().min(1).max(300).trim().optional(),
  subStrandId: z.string().max(200).optional(),
  subStrandLabel: z.string().max(300).optional(),
});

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

export const ListSessionsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.string().uuid().optional(), // ID of last item in previous page
});

export type CreateSessionInput = z.infer<typeof CreateSessionSchema>;
export type UpdateSessionInput = z.infer<typeof UpdateSessionSchema>;
export type ListSessionsQuery = z.infer<typeof ListSessionsQuerySchema>;

/**
 * POST /api/sessions/start — find existing open session or create a new one.
 * When subStrandId is provided, scopes to that sub-strand.
 * When omitted, scopes to a subject-level general session.
 */
export const FindOrCreateSessionSchema = z.object({
  mode: z.enum(['deep_dive', 'quickfire']),
  subject: z.enum(VALID_SUBJECTS),
  subStrandId: z.string().min(1).max(200).optional(),
  subStrandLabel: z.string().min(1).max(300).optional(),
});

export type FindOrCreateSessionInput = z.infer<typeof FindOrCreateSessionSchema>;
