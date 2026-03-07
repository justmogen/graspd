/**
 * admin.service.ts — Pure business logic for admin document management.
 *
 * No Express req/res here — just data in, data out.
 * This keeps the logic testable and reusable from controllers, workers, etc.
 */

import crypto from 'crypto';
import path from 'path';
import fs from 'fs/promises';
import os from 'os';
import { eq, desc, and, type SQL } from 'drizzle-orm';
import db from '../../db/client.ts';
import { curriculumDocuments, curriculumChunks } from '../../db/schema.ts';
import { uploadPdf, downloadPdf, supabase, PDF_BUCKET } from '../../lib/supabase.ts';
import { ingestSingleDocument } from '../rag/ingestDocument.ts';
import type { UploadBody, ListDocumentsQuery, RetryBody } from './admin.schema.ts';

// ─── Upload + Ingest ─────────────────────────────────────────────────────────

export interface UploadResult {
  id: string;
  storagePath: string;
}

export async function uploadDocument(
  fileBuffer: Buffer,
  originalName: string,
  body: UploadBody,
): Promise<UploadResult> {
  // 1. Upload to Supabase Storage
  const storagePath = await uploadPdf(fileBuffer, {
    grade: body.grade,
    subject: body.subject,
    contentType: body.contentType,
    filename: originalName,
  });

  // 2. Compute file hash
  const fileHash = crypto.createHash('sha256').update(fileBuffer).digest('hex');
  const title = body.title ?? originalName.replace(/\.pdf$/i, '');

  // 3. Insert document row
  const [doc] = await db
    .insert(curriculumDocuments)
    .values({
      filePath: storagePath,
      fileHash,
      grade: body.grade,
      subject: body.subject,
      contentType: body.contentType,
      term: body.term,
      year: body.year,
      title,
      storagePath,
      parseStatus: 'pending',
      embedStatus: 'pending',
      pipelineStep: 'queued',
    })
    .returning({ id: curriculumDocuments.id });

  if (!doc) throw new Error('Failed to create document record');

  // 4. Write to temp then fire-and-forget ingestion
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'graspd-'));
  const tmpPath = path.join(tmpDir, originalName);
  await fs.writeFile(tmpPath, fileBuffer);

  fireIngest(
    doc.id,
    tmpPath,
    {
      grade: body.grade,
      subject: body.subject,
      contentType: body.contentType,
      term: body.term ?? null,
      year: body.year ?? null,
      skipImages: body.skipImages,
      skipQa: body.skipQa,
    },
    tmpDir,
  );

  return { id: doc.id, storagePath };
}

// ─── List documents ──────────────────────────────────────────────────────────

export async function listDocuments(q: ListDocumentsQuery) {
  const conditions: SQL[] = [];

  if (q.grade !== undefined) conditions.push(eq(curriculumDocuments.grade, q.grade));
  if (q.subject !== undefined) conditions.push(eq(curriculumDocuments.subject, q.subject));
  if (q.contentType !== undefined)
    conditions.push(eq(curriculumDocuments.contentType, q.contentType));
  if (q.parseStatus !== undefined)
    conditions.push(eq(curriculumDocuments.parseStatus, q.parseStatus));
  if (q.embedStatus !== undefined)
    conditions.push(eq(curriculumDocuments.embedStatus, q.embedStatus));
  if (q.pipelineStep !== undefined)
    conditions.push(eq(curriculumDocuments.pipelineStep, q.pipelineStep));

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  return db
    .select()
    .from(curriculumDocuments)
    .where(where)
    .orderBy(desc(curriculumDocuments.updatedAt))
    .limit(q.limit)
    .offset(q.offset);
}

// ─── Get single document ─────────────────────────────────────────────────────

export async function getDocumentById(id: string) {
  const [doc] = await db
    .select()
    .from(curriculumDocuments)
    .where(eq(curriculumDocuments.id, id))
    .limit(1);
  return doc ?? null;
}

// ─── Retry ingestion ─────────────────────────────────────────────────────────

export async function retryDocument(id: string, opts: RetryBody) {
  const doc = await getDocumentById(id);
  if (!doc) return { found: false as const };
  if (doc.pipelineStep === 'done') return { found: true as const, alreadyDone: true as const };

  // Reset status
  await db
    .update(curriculumDocuments)
    .set({
      parseStatus: 'pending',
      embedStatus: 'pending',
      pipelineStep: 'queued',
      errorMessage: null,
      updatedAt: new Date(),
    })
    .where(eq(curriculumDocuments.id, id));

  // Delete old chunks (cascade will handle QA pairs)
  await db.delete(curriculumChunks).where(eq(curriculumChunks.documentId, id));

  // Resolve file path (download from storage or use local)
  let absolutePath: string;
  let tmpDir: string | undefined;

  if (doc.storagePath) {
    const blob = await downloadPdf(doc.storagePath);
    const buffer = Buffer.from(await blob.arrayBuffer());
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'graspd-retry-'));
    absolutePath = path.join(tmpDir, path.basename(doc.filePath));
    await fs.writeFile(absolutePath, buffer);
  } else {
    absolutePath = path.resolve(process.cwd(), doc.filePath);
  }

  fireIngest(
    id,
    absolutePath,
    {
      grade: doc.grade,
      subject: doc.subject as string,
      contentType: doc.contentType as string,
      term: doc.term,
      year: doc.year,
      skipImages: opts.skipImages,
      skipQa: opts.skipQa,
    },
    tmpDir,
  );

  return { found: true as const, alreadyDone: false as const };
}

// ─── Delete document ─────────────────────────────────────────────────────────

export async function deleteDocument(id: string) {
  const doc = await getDocumentById(id);
  if (!doc) return null;

  // Remove from Supabase Storage
  if (doc.storagePath) {
    await supabase.storage
      .from(PDF_BUCKET)
      .remove([doc.storagePath])
      .catch((err) => {
        console.warn(`[admin-service] Storage delete failed: ${doc.storagePath}`, err);
      });
  }

  // DB cascade handles chunks + images
  await db.delete(curriculumDocuments).where(eq(curriculumDocuments.id, id));
  return doc;
}

// ─── Internal helper ─────────────────────────────────────────────────────────

function fireIngest(
  documentId: string,
  absolutePath: string,
  body: {
    grade: number;
    subject: string;
    contentType: string;
    term?: number | null | undefined;
    year?: number | null | undefined;
    skipImages?: boolean | undefined;
    skipQa?: boolean | undefined;
  },
  tmpDir?: string,
) {
  const cleanup = () => {
    if (tmpDir) fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  };

  ingestSingleDocument({
    documentId,
    absolutePath,
    meta: {
      grade: body.grade,
      subject: body.subject,
      contentType: body.contentType,
      term: body.term ?? null,
      year: body.year ?? null,
    },
    skipQaGen: body.skipQa ?? false,
    skipImages: body.skipImages ?? false,
  })
    .then((r) => {
      if (r.success) {
        console.log(
          `[admin-service] Ingest ${documentId.slice(0, 8)}: OK (${r.textChunksWritten} text, ${r.imageChunksWritten} img)`,
        );
      } else {
        console.error(`[admin-service] Ingest ${documentId.slice(0, 8)}: FAILED — ${r.error}`);
      }
      cleanup();
    })
    .catch((err) => {
      // This should rarely fire — ingestSingleDocument has its own catch.
      // But guards against truly unexpected errors (OOM, etc.).
      console.error(`[admin-service] Ingest ${documentId.slice(0, 8)} unhandled:`, err);
      cleanup();
    });
}
