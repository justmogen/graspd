import type { Request, Response, NextFunction } from 'express';
import { getAuth } from '../../middleware/requireAuth.ts';
import { sendValidationError } from '../../lib/validation-error.ts';
import {
  ConversationIdParamsSchema,
  CreateConversationSchema,
  GetMessagesParamsSchema,
  ListConversationsQuerySchema,
  TruncateMessagesQuerySchema,
} from './conversation.schema.ts';
import {
  toConversationListItemResponse,
  toConversationMessageResponse,
  toConversationResponse,
} from './conversation.read-model.ts';
import * as service from './conversation.service.ts';

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = CreateConversationSchema.safeParse(req.body);
    if (!parsed.success) {
      sendValidationError(res, parsed.error, 'Invalid input.');
      return;
    }

    const { userId } = getAuth(req);
    const conversation = await service.createConversation({
      userId,
      mode: parsed.data.mode,
      subjectId: parsed.data.subjectId,
      ...(parsed.data.topicId ? { topicId: parsed.data.topicId } : {}),
      ...(parsed.data.title ? { title: parsed.data.title } : {}),
    });

    res.status(201).json(toConversationResponse(conversation));
  } catch (err) {
    next(err);
  }
}

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = ListConversationsQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      sendValidationError(res, parsed.error, 'Invalid query.');
      return;
    }

    const { userId } = getAuth(req);
    const rows = await service.listConversations({
      userId,
      limit: parsed.data.limit,
      ...(parsed.data.cursor ? { cursor: parsed.data.cursor } : {}),
    });
    res.json(rows.map(toConversationListItemResponse));
  } catch (err) {
    next(err);
  }
}

export async function getOne(req: Request<{ id: string }>, res: Response, next: NextFunction) {
  try {
    const parsed = ConversationIdParamsSchema.safeParse(req.params);
    if (!parsed.success) {
      sendValidationError(res, parsed.error, 'Invalid conversation id.');
      return;
    }

    const { userId } = getAuth(req);
    const conversation = await service.getConversation(userId, parsed.data.id);
    res.json(toConversationResponse(conversation));
  } catch (err) {
    next(err);
  }
}

// GET /api/conversations/:id/messages
export async function getMessages(req: Request<{ id: string }>, res: Response, next: NextFunction) {
  try {
    const parsed = GetMessagesParamsSchema.safeParse(req.params);
    if (!parsed.success) {
      sendValidationError(res, parsed.error, 'Invalid conversation id.');
      return;
    }

    const { userId } = getAuth(req);
    const messages = await service.getMessages(userId, parsed.data.id);
    res.json(messages.map(toConversationMessageResponse));
  } catch (err) {
    next(err);
  }
}

// DELETE /api/conversations/:id/messages?from=<messageId>
export async function truncateMessages(
  req: Request<{ id: string }, unknown, unknown, { from?: string }>,
  res: Response,
  next: NextFunction,
) {
  try {
    const paramsParsed = ConversationIdParamsSchema.safeParse(req.params);
    if (!paramsParsed.success) {
      sendValidationError(res, paramsParsed.error, 'Invalid conversation id.');
      return;
    }

    const queryParsed = TruncateMessagesQuerySchema.safeParse(req.query);
    if (!queryParsed.success) {
      sendValidationError(res, queryParsed.error, 'Invalid message id.');
      return;
    }

    const { userId } = getAuth(req);
    await service.truncateMessagesFrom(userId, paramsParsed.data.id, queryParsed.data.from);

    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

export async function remove(req: Request<{ id: string }>, res: Response, next: NextFunction) {
  try {
    const parsed = ConversationIdParamsSchema.safeParse(req.params);
    if (!parsed.success) {
      sendValidationError(res, parsed.error, 'Invalid conversation id.');
      return;
    }

    const { userId } = getAuth(req);
    await service.deleteConversation(userId, parsed.data.id);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}
