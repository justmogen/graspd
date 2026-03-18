import type { Request, Response, NextFunction } from 'express';
import { getAuth } from '../../middleware/requireAuth.ts';
import {
  CreateSessionSchema,
  ListSessionsQuerySchema,
  FindOrCreateSessionSchema,
} from './session.schema.ts';
import * as service from './session.service.ts';

// POST /api/sessions — create a new session
export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = CreateSessionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten().fieldErrors });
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
      res.status(400).json({ error: 'Invalid query', details: parsed.error.flatten().fieldErrors });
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

// POST /api/sessions/start — find or create a session scoped to a sub-strand
export async function findOrCreate(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = FindOrCreateSessionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten().fieldErrors });
      return;
    }

    const { userId } = getAuth(req);
    const { session, created } = await service.findOrCreateSession(userId, parsed.data);
    res.json({ ...session, created });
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
    const { userId } = getAuth(req);
    const fromMsgId = req.query.from as string;

    if (!fromMsgId) {
      res.status(400).json({ error: 'Missing ?from query parameter' });
      return;
    }

    await service.truncateSessionMessages(userId, req.params.id, fromMsgId);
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
