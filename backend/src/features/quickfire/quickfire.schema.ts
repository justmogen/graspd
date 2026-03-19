/**
 * Zod validation schemas for QuickFire API endpoints
 * Note: Grade is intentionally excluded and fetched server-side from student profile
 */

import { z } from 'zod';

/**
 * POST /api/quickfire/sessions
 * Create a new QuickFire session with generated questions
 */
export const CreateQuickFireSessionSchema = z.object({
  difficulty: z.enum(['easy', 'medium', 'hard']),
  timerMinutes: z.number().int().min(1).max(240), // 1 minute to 4 hours
  questionCount: z.number().int().min(5).max(50).default(15),
  // subject and grade are derived server-side from user profile
});

export type CreateQuickFireSessionInput = z.infer<typeof CreateQuickFireSessionSchema>;

/**
 * POST /api/quickfire/questions/:questionId/submit
 * Submit an answer and get immediate evaluation
 */
export const SubmitAnswerSchema = z.object({
  studentAnswer: z.string().min(1).max(10), // "A", "B", "C", "D"
  timeSpentSeconds: z.number().int().min(0).optional(),
});

export type SubmitAnswerInput = z.infer<typeof SubmitAnswerSchema>;

/**
 * PATCH /api/quickfire/questions/:questionId/flag
 * Toggle question flag status
 */
export const ToggleFlagSchema = z.object({
  isFlagged: z.boolean(),
});

export type ToggleFlagInput = z.infer<typeof ToggleFlagSchema>;

/**
 * POST /api/quickfire/sessions/:sessionId/complete
 * Mark session as completed
 */
export const CompleteSessionSchema = z.object({
  timeSpentSeconds: z.number().int().min(0),
});

export type CompleteSessionInput = z.infer<typeof CompleteSessionSchema>;

/**
 * UUID parameter validation
 */
export const UuidParamSchema = z.object({
  id: z.string().uuid(),
});

export const SessionIdParamSchema = z.object({
  sessionId: z.string().uuid(),
});

export const QuestionIdParamSchema = z.object({
  questionId: z.string().uuid(),
});

export type UuidParam = z.infer<typeof UuidParamSchema>;
export type SessionIdParam = z.infer<typeof SessionIdParamSchema>;
export type QuestionIdParam = z.infer<typeof QuestionIdParamSchema>;
