/**
 * conversation.controller.ts — Express handler for message history.
 */

import type { Request, Response, NextFunction } from 'express';
import { getAuth } from '../../middleware/requireAuth.ts';
import { GetMessagesParamsSchema } from './conversation.schema.ts';
import * as service from './conversation.service.ts';

// GET /api/sessions/:id/messages
export async function getMessages(req: Request<{ id: string }>, res: Response, next: NextFunction) {
  try {
    const parsed = GetMessagesParamsSchema.safeParse(req.params);
    if (!parsed.success) {
      res
        .status(400)
        .json({ error: 'Invalid session id.', details: parsed.error.flatten().fieldErrors });
      return;
    }

    const { userId } = getAuth(req);
    const messages = await service.getMessages(userId, parsed.data.id);
    res.json(messages);
  } catch (err) {
    next(err);
  }
}
