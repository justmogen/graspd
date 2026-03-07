/**
 * student.schema.ts — Zod validation schemas for /api/me endpoints.
 *
 * Keeps all request validation logic out of the controller.
 * Exported types are used by the service layer for type safety.
 */

import { z } from 'zod';

// POST /api/me — Create profile at onboarding completion

export const CreateProfileSchema = z.object({
  firstName: z.string().min(1, 'First name is required').max(100).trim(),
  lastName: z.string().max(100).trim().optional(),
  schoolName: z.string().max(200).trim().optional(),
  grade: z
    .number({ required_error: 'Grade is required', invalid_type_error: 'Grade must be a number' })
    .int()
    .min(1, 'Grade must be at least 1')
    .max(12, 'Grade must be 12 or below'),
  learningGoal: z.enum(['deep_understanding', 'exam_readiness', 'both'], {
    required_error: 'Learning goal is required',
  }),
});

// PATCH /api/me — Partial update from settings page

export const UpdateProfileSchema = z
  .object({
    firstName: z.string().min(1).max(100).trim().optional(),
    lastName: z.string().max(100).trim().nullable().optional(),
    schoolName: z.string().max(200).trim().nullable().optional(),
    grade: z.number().int().min(1).max(12).optional(),
    learningGoal: z.enum(['deep_understanding', 'exam_readiness', 'both']).optional(),
    // defaultMode can be manually overridden without changing the learning goal
    defaultMode: z.enum(['deep_dive', 'quickfire']).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update.',
  });

// Inferred types

export type CreateProfileInput = z.infer<typeof CreateProfileSchema>;
export type UpdateProfileInput = z.infer<typeof UpdateProfileSchema>;
