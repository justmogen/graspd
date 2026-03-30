import crypto from 'crypto';
import path from 'path';
import fs from 'fs/promises';
import os from 'os';
import { and, desc, eq, inArray, lt, or, sql, type SQL } from 'drizzle-orm';
import db from '../../db/client.ts';
import {
  curriculumChunks,
  curriculumDocuments,
  syntheticQaPairs,
  curriculumTopics,
} from '../../db/schema.ts';
import { AppError } from '../../lib/AppError.ts';
import { uploadPdf, downloadPdf, supabase, PDF_BUCKET } from '../../lib/supabase.ts';
import { ingestSingleDocument } from '../../platform/retrieval/index.ts';
import { logger } from '../../platform/logging/logger.ts';
import type { ListDocumentsQuery, ListDocumentsResult, RetryBody, UploadBody, UploadResult } from './admin.types.ts';

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

async function resolveTopicContext(subjectId: string, topicId: string, grade: number) {
  const topic = await db.query.curriculumTopics.findFirst({
    where: and(eq(curriculumTopics.id, topicId), eq(curriculumTopics.subjectId, subjectId)),
    with: {
      subject: true,
    },
  });

  if (!topic) {
    throw AppError.badRequest('Invalid subject/topic mapping for upload metadata.');
  }
  if (!topic.subject.isActive || !topic.isActive) {
    throw AppError.badRequest('Selected subject or topic is inactive.');
  }
  if (topic.grade !== grade) {
    throw AppError.badRequest('Selected topic does not match the provided grade.');
  }

  return {
    subjectSlug: slugify(topic.subject.name),
    topicName: topic.name,
  };
}

export async function uploadDocument(
  fileBuffer: Buffer,
  originalName: string,
  body: UploadBody,
): Promise<UploadResult> {
  const topicCtx = await resolveTopicContext(body.subjectId, body.topicId, body.grade);

  const storagePath = await uploadPdf(fileBuffer, {
    grade: body.grade,
    subject: topicCtx.subjectSlug,
    contentType: body.contentType,
    filename: originalName,
  });

  const fileHash = crypto.createHash('sha256').update(fileBuffer).digest('hex');
  const title = body.title ?? originalName.replace(/\.pdf$/i, '');

  const [doc] = await db
    .insert(curriculumDocuments)
    .values({
      filePath: storagePath,
      fileHash,
      grade: body.grade,
      subjectId: body.subjectId,
      topicId: body.topicId,
      contentType: body.contentType,
      title,
      storagePath,
      fileSizeBytes: fileBuffer.byteLength,
      pipelineStep: 'queued',
    })
    .returning({ id: curriculumDocuments.id });

  if (!doc) throw AppError.pipeline('Failed to create document record');

  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'graspd-'));
  const tmpPath = path.join(tmpDir, originalName);
  await fs.writeFile(tmpPath, fileBuffer);

  fireIngest(
    doc.id,
    tmpPath,
    {
      grade: body.grade,
      contentType: body.contentType,
      subjectId: body.subjectId,
      topicId: body.topicId,
      skipQa: body.skipQa === true || body.skipQa === 'true',
    },
    tmpDir,
  );

  return { id: doc.id, storagePath };
}

export async function listDocuments(q: ListDocumentsQuery): Promise<ListDocumentsResult> {
  const conditions: SQL[] = [];

  if (q.grade !== undefined) conditions.push(eq(curriculumDocuments.grade, q.grade));
  if (q.subjectId !== undefined) conditions.push(eq(curriculumDocuments.subjectId, q.subjectId));
  if (q.topicId !== undefined) conditions.push(eq(curriculumDocuments.topicId, q.topicId));
  if (q.contentType !== undefined)
    conditions.push(eq(curriculumDocuments.contentType, q.contentType));
  if (q.pipelineStep !== undefined)
    conditions.push(eq(curriculumDocuments.pipelineStep, q.pipelineStep));

  if (q.cursor) {
    const [cursorRow] = await db
      .select({ id: curriculumDocuments.id, updatedAt: curriculumDocuments.updatedAt })
      .from(curriculumDocuments)
      .where(eq(curriculumDocuments.id, q.cursor))
      .limit(1);

    if (!cursorRow) {
      throw AppError.badRequest('Invalid cursor.');
    }

    conditions.push(
      or(
        lt(curriculumDocuments.updatedAt, cursorRow.updatedAt),
        and(
          eq(curriculumDocuments.updatedAt, cursorRow.updatedAt),
          lt(curriculumDocuments.id, cursorRow.id),
        ),
      )!,
    );
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const limit = q.limit ?? 50;

  const documents = await db
    .select()
    .from(curriculumDocuments)
    .where(where)
    .orderBy(desc(curriculumDocuments.updatedAt), desc(curriculumDocuments.id))
    .limit(limit);

  const [totalsRow] = await db
    .select({
      totalCount: sql<number>`count(*)`,
      totalBytes: sql<number>`coalesce(sum(${curriculumDocuments.fileSizeBytes}), 0)`,
    })
    .from(curriculumDocuments)
    .where(where);

  const nextCursor =
    documents.length === limit ? (documents[documents.length - 1]?.id ?? null) : null;

  return {
    documents,
    totalCount: Number(totalsRow?.totalCount ?? 0),
    totalBytes: Number(totalsRow?.totalBytes ?? 0),
    nextCursor,
  };
}

export async function getDocumentById(id: string) {
  const doc = await db.query.curriculumDocuments.findFirst({
    where: eq(curriculumDocuments.id, id),
    with: {
      subject: true,
      topic: true,
    },
  });

  return doc ?? null;
}

export async function retryDocument(id: string, opts: RetryBody) {
  const doc = await getDocumentById(id);
  if (!doc) return { found: false as const };
  if (doc.pipelineStep === 'done') return { found: true as const, alreadyDone: true as const };

  await db
    .update(curriculumDocuments)
    .set({
      pipelineStep: 'queued',
      errorMessage: null,
      updatedAt: new Date(),
    })
    .where(eq(curriculumDocuments.id, id));

  try {
    await db.delete(curriculumChunks).where(eq(curriculumChunks.documentId, id));
  } catch (err) {
    const cause = err instanceof Error && err.cause instanceof Error ? err.cause : err;
    const pgErr = cause as Record<string, string | undefined>;
    if (pgErr['code'] === '23503') {
      const chunkRows = await db
        .select({ id: curriculumChunks.id })
        .from(curriculumChunks)
        .where(eq(curriculumChunks.documentId, id));

      if (chunkRows.length > 0) {
        await db.delete(syntheticQaPairs).where(
          inArray(
            syntheticQaPairs.chunkId,
            chunkRows.map((row) => row.id),
          ),
        );
      }

      await db.delete(curriculumChunks).where(eq(curriculumChunks.documentId, id));
    } else {
      const rootMsg = pgErr['message'] ?? 'Unknown DB error while clearing chunks';
      const detail = pgErr['detail'] ? ` — ${pgErr['detail']}` : '';
      const hint = pgErr['hint'] ? ` (hint: ${pgErr['hint']})` : '';
      throw AppError.pipeline(`Retry cleanup failed: ${rootMsg}${detail}${hint}`);
    }
  }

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
      contentType: doc.contentType as string,
      subjectId: doc.subjectId,
      topicId: doc.topicId,
      skipQa: opts.skipQa === true || opts.skipQa === 'true',
    },
    tmpDir,
  );

  return { found: true as const, alreadyDone: false as const };
}

export async function deleteDocument(id: string) {
  const doc = await getDocumentById(id);
  if (!doc) return null;

  if (doc.storagePath) {
    await supabase.storage
      .from(PDF_BUCKET)
      .remove([doc.storagePath])
      .catch((err) => {
        logger.warn({ storagePath: doc.storagePath, err }, '[admin-service] Storage delete failed');
      });
  }

  await db.delete(curriculumDocuments).where(eq(curriculumDocuments.id, id));
  return doc;
}

function fireIngest(
  documentId: string,
  absolutePath: string,
  body: {
    grade: number;
    contentType: string;
    subjectId: string;
    topicId: string;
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
      contentType: body.contentType,
      subjectId: body.subjectId,
      topicId: body.topicId,
    },
    skipQaGen: body.skipQa ?? false,
  })
    .then((r) => {
      if (!r.success) {
        logger.error({ documentId, error: r.error }, '[admin-service] Ingest failed');
      }
      cleanup();
    })
    .catch((err) => {
      logger.error({ documentId, err }, '[admin-service] Ingest unhandled failure');
      cleanup();
    });
}
