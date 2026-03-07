/**
 * admin.controller.ts — Request/response handling for admin endpoints.
 *
 * Validates input via Zod, delegates to admin.service, shapes responses.
 * No raw DB queries here — that's the service's job.
 */

import type { Request, Response, NextFunction } from 'express';
import { UploadBodySchema, ListDocumentsQuerySchema, RetryBodySchema } from './admin.schema.ts';
import * as service from './admin.service.ts';

// ─── POST /upload ────────────────────────────────────────────────────────────

export async function upload(req: Request, res: Response, next: NextFunction) {
  try {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'Missing "file" field (PDF required)' });
      return;
    }

    const parsed = UploadBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res
        .status(400)
        .json({ error: 'Invalid metadata', details: parsed.error.flatten().fieldErrors });
      return;
    }

    const result = await service.uploadDocument(file.buffer, file.originalname, parsed.data);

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

// ─── GET /documents ──────────────────────────────────────────────────────────

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = ListDocumentsQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res
        .status(400)
        .json({ error: 'Invalid query params', details: parsed.error.flatten().fieldErrors });
      return;
    }

    const docs = await service.listDocuments(parsed.data);
    res.json({ documents: docs, count: docs.length, offset: parsed.data.offset });
  } catch (err) {
    next(err);
  }
}

// ─── GET /documents/:id ─────────────────────────────────────────────────────

export async function getOne(req: Request, res: Response, next: NextFunction) {
  try {
    const id = String(req.params.id);
    const doc = await service.getDocumentById(id);
    if (!doc) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }
    res.json(doc);
  } catch (err) {
    next(err);
  }
}

// ─── POST /documents/:id/retry ──────────────────────────────────────────────

export async function retry(req: Request, res: Response, next: NextFunction) {
  try {
    const id = String(req.params.id);
    const bodyParsed = RetryBodySchema.safeParse(req.body);
    const opts = bodyParsed.success ? bodyParsed.data : { skipImages: false, skipQa: false };

    const result = await service.retryDocument(id, opts);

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

// ─── DELETE /documents/:id ───────────────────────────────────────────────────

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    const id = String(req.params.id);
    const doc = await service.deleteDocument(id);
    if (!doc) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }
    res.json({ id, message: 'Document and all associated data deleted.' });
  } catch (err) {
    next(err);
  }
}
