/**
 * workspace.controller.ts — HTTP handlers for workspace endpoints
 *
 * Handles request validation, authentication, and delegation to service layer.
 */

import type { Request, Response, NextFunction } from 'express';
import { getAuth } from '../../middleware/requireAuth.ts';
import { CreateWorkspaceSchema, UpdateWorkspaceSchema } from './workspace.schema.ts';
import * as service from './workspace.service.ts';
import { AppError } from '../../lib/AppError.ts';
import type { WorkspaceDetail, SourceRow, ChatMessageRow } from './workspace.service.ts';

function toWorkspace(w: WorkspaceDetail) {
  return {
    id: w.id,
    name: w.name,
    description: w.description,
    createdAt: w.created_at,
    updatedAt: w.updated_at,
    sourceCount: w.source_count,
    noteCount: w.note_count,
    chatCount: w.chat_count,
  };
}

function toSource(s: SourceRow) {
  return {
    id: s.id,
    workspaceId: s.workspace_id,
    name: s.source_name,
    type: s.source_type,
    addedAt: s.created_at,
  };
}

function toMessage(m: ChatMessageRow) {
  return {
    id: m.id,
    role: m.role,
    content: m.content,
    sourceReferences: m.source_references ? (JSON.parse(m.source_references) as string[]) : [],
    timestamp: m.created_at,
  };
}

/**
 * POST /api/workspaces
 * Create a new workspace for the authenticated user
 */
export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = CreateWorkspaceSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Invalid workspace data',
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { userId } = getAuth(req);
    if (!userId) throw AppError.unauthorized();

    const workspace = await service.createWorkspace(userId, parsed.data);
    res.status(201).json(toWorkspace(workspace));
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/workspaces
 * List all workspaces for the authenticated user
 */
export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const { userId } = getAuth(req);
    if (!userId) throw AppError.unauthorized();

    const workspaces = await service.listWorkspaces(userId);
    res.json(workspaces.map(toWorkspace));
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/workspaces/:id
 * Get a single workspace by ID
 */
export async function get(req: Request<{ id: string }>, res: Response, next: NextFunction) {
  try {
    const { userId } = getAuth(req);
    if (!userId) throw AppError.unauthorized();

    const workspace = await service.getWorkspace(userId, req.params.id);
    if (!workspace) {
      throw AppError.notFound('Workspace not found');
    }

    res.json(toWorkspace(workspace));
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/workspaces/:id
 * Update a workspace
 */
export async function update(req: Request<{ id: string }>, res: Response, next: NextFunction) {
  try {
    const parsed = UpdateWorkspaceSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Invalid workspace data',
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { userId } = getAuth(req);
    if (!userId) throw AppError.unauthorized();

    const workspace = await service.updateWorkspace(userId, req.params.id, parsed.data);
    if (!workspace) {
      throw AppError.notFound('Workspace not found');
    }

    res.json(toWorkspace(workspace));
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/workspaces/:id
 * Delete a workspace
 */
export async function remove(req: Request<{ id: string }>, res: Response, next: NextFunction) {
  try {
    const { userId } = getAuth(req);
    if (!userId) throw AppError.unauthorized();

    const deleted = await service.deleteWorkspace(userId, req.params.id);
    if (!deleted) {
      throw AppError.notFound('Workspace not found');
    }

    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/workspaces/:id/chat
 * Send a message to the workspace AI and get a response
 */
export async function chat(
  req: Request<{ id: string }, unknown, { message: string; sourceIds?: string[] }>,
  res: Response,
  next: NextFunction,
) {
  try {
    const { userId } = getAuth(req);
    if (!userId) throw AppError.unauthorized();

    const { message, sourceIds = [] } = req.body;
    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      res.status(400).json({ error: 'Message is required' });
      return;
    }

    const response = await service.processWorkspaceChat(userId, req.params.id, message, sourceIds);
    res.json(response);
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/workspaces/:id/sources
 * Upload a source file — expects multipart/form-data with field name "file"
 */
export async function addSource(req: Request<{ id: string }>, res: Response, next: NextFunction) {
  try {
    const { userId } = getAuth(req);
    if (!userId) throw AppError.unauthorized();

    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'A file is required' });
      return;
    }

    const source = await service.addWorkspaceSource(userId, req.params.id, {
      buffer: file.buffer,
      originalname: file.originalname,
      mimetype: file.mimetype,
    });

    res.status(201).json(toSource(source));
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/workspaces/:id/sources
 * List all sources for a workspace
 */
export async function listSources(req: Request<{ id: string }>, res: Response, next: NextFunction) {
  try {
    const { userId } = getAuth(req);
    if (!userId) throw AppError.unauthorized();

    const sources = await service.listWorkspaceSources(userId, req.params.id);
    res.json(sources.map(toSource));
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/workspaces/:id/sources/:sourceId
 * Remove a source from a workspace
 */
export async function deleteSource(
  req: Request<{ id: string; sourceId: string }>,
  res: Response,
  next: NextFunction,
) {
  try {
    const { userId } = getAuth(req);
    if (!userId) throw AppError.unauthorized();

    const deleted = await service.removeWorkspaceSource(userId, req.params.id, req.params.sourceId);
    if (!deleted) throw AppError.notFound('Source not found');

    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/workspaces/:id/messages
 * Load persisted chat history for a workspace
 */
export async function getMessages(req: Request<{ id: string }>, res: Response, next: NextFunction) {
  try {
    const { userId } = getAuth(req);
    if (!userId) throw AppError.unauthorized();

    const messages = await service.listChatMessages(userId, req.params.id);
    res.json(messages.map(toMessage));
  } catch (err) {
    next(err);
  }
}
