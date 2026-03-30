import type { Request, Response, NextFunction } from 'express';
import { getAuth } from '../../../middleware/requireAuth.ts';
import { askTutoring } from '../../../domains/tutoring/tutoring.service.ts';
import { parseAskBody } from './rag.ask.schema.ts';

export async function ask(req: Request, res: Response, next: NextFunction) {
  try {
    const { userId } = getAuth(req);

    const body = parseAskBody(req.body);

    const idempotencyKey = req.get('Idempotency-Key') ?? undefined;

    const output = await askTutoring({
      userId,
      query: body.query,
      grade: body.grade,
      mode: body.mode,
      contextMode: body.contextMode,
      history: body.history,
      ...(req.abortSignal ? { abortSignal: req.abortSignal } : {}),
      ...(body.subjectId ? { subjectId: body.subjectId } : {}),
      ...(body.topicId ? { topicId: body.topicId } : {}),
      ...(body.conversationId ? { conversationId: body.conversationId } : {}),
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
