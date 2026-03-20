/**
 * Grade is intentionally excluded from CreateSessionSchema.
 * It is fetched server-side from the student profile so the client
 * can never spoof a grade different from their onboarding value.
 *
 * Taxonomy hierarchy (ID-based):
 *   - subjectId: References admin-created curriculum subject
 *   - topicId: References admin-created topic under that subject
 *   - subtopicId: References parser-derived subtopic (from uploaded files)
 */

import { z } from 'zod';

export const CreateSessionSchema = z.object({
  mode: z.enum(['deep_dive', 'quickfire']),
  subjectId: z.string().uuid('Must be a valid subject UUID'),
  topicId: z.string().uuid('Must be a valid topic UUID'),
  subtopicId: z.string().uuid('Must be a valid subtopic UUID').optional(),
  // grade is derived server-side from req.auth userId → student profile
  title: z.string().min(1).max(300).trim().optional(),
});

export const UpdateSessionSchema = z
  .object({
    title: z.string().min(1).max(200).trim().optional(),
    subtopicId: z.string().uuid().nullable().optional(),
    ended: z.boolean().optional(), // true → endedAt = now()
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
