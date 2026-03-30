import { z } from 'zod';
import { toValidationAppError } from '../../../lib/validation-error.ts';

const MessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().min(1).max(4000),
});

const ContextModeSchema = z.enum(['general', 'subject', 'topic']);
const TutoringModeSchema = z.enum(['deep_dive', 'quickfire']);

const AskBodySchema = z.object({
  query: z.string().min(1).max(2000),
  grade: z.coerce.number().int().min(4).max(10),
  mode: TutoringModeSchema.optional().default('deep_dive'),
  contextMode: ContextModeSchema.optional().default('topic'),
  subjectId: z.string().uuid().optional(),
  topicId: z.string().uuid().optional(),
  history: z.array(MessageSchema).max(10).optional().default([]),
  conversationId: z.string().uuid().optional(),
});

export function parseAskBody(body: unknown) {
  const parsed = AskBodySchema.safeParse(body);
  if (!parsed.success) {
    throw toValidationAppError(parsed.error, 'Invalid input');
  }
  return parsed.data;
}
