import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { sendValidationError } from '../../../lib/validation-error.ts';
import { getAuth } from '../../../middleware/requireAuth.ts';
import { askTutoring } from '../../../domains/tutoring/tutoring.service.ts';

const MessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().min(1).max(4000),
});

const ContextModeSchema = z.enum(['general', 'subject', 'topic']);

const AskBodySchema = z.object({
  query: z.string().min(1).max(2000),
  grade: z.coerce.number().int().min(4).max(10),
  contextMode: ContextModeSchema.optional().default('topic'),
  subjectId: z.string().uuid().optional(),
  topicId: z.string().uuid().optional(),
  history: z.array(MessageSchema).max(10).optional().default([]),
  conversationId: z.string().uuid().optional(),
});

export async function ask(req: Request, res: Response, next: NextFunction) {
  try {
    const { userId } = getAuth(req);

    const parsed = AskBodySchema.safeParse(req.body);
    if (!parsed.success) {
      sendValidationError(res, parsed.error, 'Invalid input');
      return;
    }

    const idempotencyKey = req.get('Idempotency-Key') ?? undefined;

    const output = await askTutoring({
      userId,
      query: parsed.data.query,
      grade: parsed.data.grade,
      contextMode: parsed.data.contextMode,
      history: parsed.data.history,
      ...(parsed.data.subjectId ? { subjectId: parsed.data.subjectId } : {}),
      ...(parsed.data.topicId ? { topicId: parsed.data.topicId } : {}),
      ...(parsed.data.conversationId ? { conversationId: parsed.data.conversationId } : {}),
      ...(idempotencyKey ? { idempotencyKey } : {}),
    });

    if (output.conversationId) {
      res.setHeader('X-Graspd-Conversation-Id', output.conversationId);
    }

    for (const [key, value] of Object.entries(output.headers)) {
      res.setHeader(key, value);
    }

    output.stream.pipeTextStreamToResponse(res);
  } catch (err) {
    next(err);
  }
}
