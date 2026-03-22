import type { Request, Response, NextFunction } from 'express';
import { getAuth } from '../../middleware/requireAuth.ts';
import { sendValidationError } from '../../lib/validation-error.ts';
import { GetMessagesParamsSchema } from './conversation.schema.ts';
import * as service from './conversation.service.ts';

// GET /api/sessions/:id/messages
export async function getMessages(req: Request<{ id: string }>, res: Response, next: NextFunction) {
  try {
    const parsed = GetMessagesParamsSchema.safeParse(req.params);
    if (!parsed.success) {
      sendValidationError(res, parsed.error, 'Invalid session id.');
      return;
    }

    const { userId } = getAuth(req);
    const messages = await service.getMessages(userId, parsed.data.id);
    res.json(messages);
  } catch (err) {
    next(err);
  }
}
