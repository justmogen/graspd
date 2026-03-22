import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { getAuth } from '../../middleware/requireAuth.ts';
import { sendValidationError } from '../../lib/validation-error.ts';
import { CreateSessionSchema, ListSessionsQuerySchema } from './session.schema.ts';
import * as service from './session.service.ts';

const TruncateParamsSchema = z.object({
  id: z.string().uuid('Invalid session id'),
});

const TruncateQuerySchema = z.object({
  from: z.string().uuid('Invalid message id'),
});

// POST /api/sessions — create a new session
export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = CreateSessionSchema.safeParse(req.body);
    if (!parsed.success) {
      sendValidationError(res, parsed.error, 'Invalid input');
      return;
    }

    const { userId } = getAuth(req);
    const session = await service.createSession(userId, parsed.data);
    res.status(201).json(session);
  } catch (err) {
    next(err);
  }
}

// GET /api/sessions — list user's sessions with pagination
export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = ListSessionsQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      sendValidationError(res, parsed.error, 'Invalid query');
      return;
    }

    const { userId } = getAuth(req);
    const sessions = await service.listSessions(userId, parsed.data);
    res.json(sessions);
  } catch (err) {
    next(err);
  }
}

// GET /api/sessions/:id — get a single session
export async function getOne(req: Request<{ id: string }>, res: Response, next: NextFunction) {
  try {
    const { userId } = getAuth(req);
    const session = await service.getSession(userId, req.params.id);
    res.json(session);
  } catch (err) {
    next(err);
  }
}

// DELETE /api/sessions/:id/messages?from=:fromMsgId — truncate session messages
export async function truncateMessages(
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction,
) {
  try {
    const parsedParams = TruncateParamsSchema.safeParse(req.params);
    if (!parsedParams.success) {
      sendValidationError(res, parsedParams.error, 'Invalid session id');
      return;
    }

    const parsedQuery = TruncateQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      sendValidationError(res, parsedQuery.error, 'Invalid truncate query');
      return;
    }

    const { userId } = getAuth(req);
    await service.truncateSessionMessages(userId, parsedParams.data.id, parsedQuery.data.from);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/sessions/:id - remove session
export async function remove(req: Request<{ id: string }>, res: Response, next: NextFunction) {
  try {
    const { userId } = getAuth(req);
    await service.deleteSession(userId, req.params.id);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}
