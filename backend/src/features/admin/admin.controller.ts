/**
 * admin.controller.ts — Request/response handling for admin endpoints.
 *
 * Validates input via Zod, delegates to admin.service, shapes responses.
 * No raw DB queries here — that's the service's job.
 */

import type { Request, Response, NextFunction } from 'express';
import { sendValidationError } from '../../lib/validation-error.ts';
import {
  UploadBodySchema,
  ListDocumentsQuerySchema,
  RetryBodySchema,
  CreateSubjectBodySchema,
  UpdateSubjectBodySchema,
  CreateTopicBodySchema,
  UpdateTopicBodySchema,
  ListTopicsQuerySchema,
} from './admin.schema.ts';
import {
  createSubject as createSubjectService,
  listSubjects as listSubjectsService,
  updateSubject as updateSubjectService,
  createTopic as createTopicService,
  listTopics as listTopicsService,
  updateTopic as updateTopicService,
  listDerivedSubtopics as listDerivedSubtopicsService,
  uploadDocument,
  listDocuments,
  getDocumentById,
  retryDocument,
  deleteDocument,
} from './admin.service.ts';

// ─── Subject/topic taxonomy management
export async function createSubject(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = CreateSubjectBodySchema.safeParse(req.body);
    if (!parsed.success) {
      sendValidationError(res, parsed.error, 'Invalid subject payload');
      return;
    }

    const row = await createSubjectService(parsed.data);
    res.status(201).json(row);
  } catch (err) {
    next(err);
  }
}

export async function listSubjects(_req: Request, res: Response, next: NextFunction) {
  try {
    const rows = await listSubjectsService();
    res.json({ subjects: rows });
  } catch (err) {
    next(err);
  }
}

export async function updateSubject(req: Request, res: Response, next: NextFunction) {
  try {
    const id = String(req.params.id);
    const parsed = UpdateSubjectBodySchema.safeParse(req.body);
    if (!parsed.success) {
      sendValidationError(res, parsed.error, 'Invalid subject payload');
      return;
    }

    const row = await updateSubjectService(id, parsed.data);
    res.json(row);
  } catch (err) {
    next(err);
  }
}

export async function createTopic(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = CreateTopicBodySchema.safeParse(req.body);
    if (!parsed.success) {
      sendValidationError(res, parsed.error, 'Invalid topic payload');
      return;
    }

    const row = await createTopicService(parsed.data);
    res.status(201).json(row);
  } catch (err) {
    next(err);
  }
}

export async function listTopics(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = ListTopicsQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      sendValidationError(res, parsed.error, 'Invalid topic query');
      return;
    }

    const rows = await listTopicsService(parsed.data);
    res.json({ topics: rows });
  } catch (err) {
    next(err);
  }
}

export async function updateTopic(req: Request, res: Response, next: NextFunction) {
  try {
    const id = String(req.params.id);
    const parsed = UpdateTopicBodySchema.safeParse(req.body);
    if (!parsed.success) {
      sendValidationError(res, parsed.error, 'Invalid topic payload');
      return;
    }

    const row = await updateTopicService(id, parsed.data);
    res.json(row);
  } catch (err) {
    next(err);
  }
}

export async function listDerivedSubtopics(req: Request, res: Response, next: NextFunction) {
  try {
    const topicId = String(req.params.topicId);
    const rows = await listDerivedSubtopicsService(topicId);
    res.json({ subtopics: rows });
  } catch (err) {
    next(err);
  }
}

// ─── POST /upload
export async function upload(req: Request, res: Response, next: NextFunction) {
  try {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'Missing "file" field (PDF required)' });
      return;
    }

    const parsed = UploadBodySchema.safeParse(req.body);
    if (!parsed.success) {
      sendValidationError(res, parsed.error, 'Invalid metadata');
      return;
    }

    const result = await uploadDocument(file.buffer, file.originalname, parsed.data);

    res.status(201).json({
      id: result.id,
      storagePath: result.storagePath,
      pipelineStep: 'queued',
      message: 'Upload accepted. Ingestion started in background.',
    });
  } catch (err) {
    next(err);
  }
}

// ─── GET /documents
export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = ListDocumentsQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      sendValidationError(res, parsed.error, 'Invalid query params');
      return;
    }

    const result = await listDocuments(parsed.data);
    res.json({
      documents: result.documents,
      count: result.totalCount,
      totalBytes: result.totalBytes,
      nextCursor: result.nextCursor,
    });
  } catch (err) {
    next(err);
  }
}

// ─── GET /documents/:id
export async function getOne(req: Request, res: Response, next: NextFunction) {
  try {
    const id = String(req.params.id);
    const doc = await getDocumentById(id);
    if (!doc) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }
    res.json(doc);
  } catch (err) {
    next(err);
  }
}

// ─── POST /documents/:id/retry
export async function retry(req: Request, res: Response, next: NextFunction) {
  try {
    const id = String(req.params.id);
    const bodyParsed = RetryBodySchema.safeParse(req.body);
    const opts = bodyParsed.success ? bodyParsed.data : { skipQa: false };

    const result = await retryDocument(id, opts);

    if (!result.found) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }
    if (result.alreadyDone) {
      res.status(400).json({ error: 'Document already fully processed' });
      return;
    }

    res.json({ id, pipelineStep: 'queued', message: 'Retry started.' });
  } catch (err) {
    next(err);
  }
}

// ─── DELETE /documents/:id
export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    const id = String(req.params.id);
    const doc = await deleteDocument(id);
    if (!doc) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }
    res.json({ id, message: 'Document and all associated data deleted.' });
  } catch (err) {
    next(err);
  }
}
