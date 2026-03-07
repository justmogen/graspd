/**
 * conversation.controller.ts — Express handler for message history.
 */

import type { Request, Response, NextFunction } from 'express';
import { getAuth } from '../../middleware/requireAuth.ts';
import * as service from './conversation.service.ts';

// GET /api/sessions/:id/messages
export async function getMessages(req: Request<{ id: string }>, res: Response, next: NextFunction) {
  try {
    const { userId } = getAuth(req);
    const messages = await service.getMessages(userId, req.params.id);
    res.json(messages);
  } catch (err) {
    next(err);
  }
}
