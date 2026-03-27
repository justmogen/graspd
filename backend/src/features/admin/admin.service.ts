import crypto from 'crypto';
import path from 'path';
import fs from 'fs/promises';
import os from 'os';
import { eq, desc, and, lt, or, sql, inArray, type SQL } from 'drizzle-orm';
import db from '../../db/client.ts';
import {
  curriculumDocuments,
  curriculumChunks,
  syntheticQaPairs,
  curriculumSubjects,
  curriculumTopics,
} from '../../db/schema.ts';
import { uploadPdf, downloadPdf, supabase, PDF_BUCKET } from '../../lib/supabase.ts';
import { AppError } from '../../lib/AppError.ts';
import { ttlCache } from '../../lib/ttl-cache.ts';
import { ingestSingleDocument } from '../../platform/retrieval/ingest-document.ts';

interface UploadBody {
  grade: number;
  subjectId: string;
  topicId: string;
  contentType:
    | 'curriculum_design'
    | 'notes'
    | 'scheme_of_work'
    | 'lesson_plan'
    | 'knec_exam'
    | 'knec_scoring_guide';
  title?: string | undefined;
  skipQa?: boolean | 'true' | 'false' | undefined;
}

interface ListDocumentsQuery {
  grade?: number | undefined;
  subjectId?: string | undefined;
  topicId?: string | undefined;
  contentType?: UploadBody['contentType'] | undefined;
  pipelineStep?:
    | 'uploading'
    | 'queued'
    | 'parsing'
    | 'chunked'
    | 'embedding'
    | 'qa_generating'
    | 'done'
    | 'failed'
    | undefined;
  limit?: number | undefined;
  cursor?: string | undefined;
}

interface ListDocumentsResult {
  documents: (typeof curriculumDocuments.$inferSelect)[];
  totalCount: number;
  totalBytes: number;
  nextCursor: string | null;
}

interface RetryBody {
  skipQa?: boolean | 'true' | 'false' | undefined;
}

interface CreateSubjectBody {
  name: string;
  slug: string;
  sortOrder?: number | undefined;
}

interface UpdateSubjectBody {
  name?: string | undefined;
  slug?: string | undefined;
  isActive?: boolean | undefined;
  sortOrder?: number | undefined;
}

interface CreateTopicBody {
  subjectId: string;
  grade: number;
  name: string;
  sortOrder?: number | undefined;
}

interface UpdateTopicBody {
  name?: string | undefined;
  isActive?: boolean | undefined;
  sortOrder?: number | undefined;
}

interface ListTopicsQuery {
  subjectId?: string | undefined;
  grade?: number | undefined;
  includeInactive?: boolean | 'true' | 'false' | undefined;
}

const TAXONOMY_TTL_MS = 30_000;
const TAXONOMY_CACHE_PREFIX = 'taxonomy:';

function invalidateTaxonomyCache(): void {
  ttlCache.deleteByPrefix(TAXONOMY_CACHE_PREFIX);
}

// ─── Upload + Ingest
export interface UploadResult {
  id: string;
  storagePath: string;
}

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

  // 1. Upload to Supabase Storage
  const storagePath = await uploadPdf(fileBuffer, {
    grade: body.grade,
    subject: topicCtx.subjectSlug,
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

  // 4. Write to temp then fire-and-forget ingestion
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

// ─── List documents ──────────────────────────────────────────────────────────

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

// ─── Taxonomy management ────────────────────────────────────────────────────

export async function createSubject(body: CreateSubjectBody) {
  const [existingBySlug] = await db
    .select({ id: curriculumSubjects.id })
    .from(curriculumSubjects)
    .where(eq(curriculumSubjects.slug, body.slug))
    .limit(1);

  if (existingBySlug) {
    throw AppError.conflict('A subject with this slug already exists.');
  }

  const [row] = await db
    .insert(curriculumSubjects)
    .values({
      name: body.name.trim(),
      slug: body.slug,
      sortOrder: body.sortOrder ?? 0,
    })
    .returning();

  invalidateTaxonomyCache();

  return row;
}

export async function listSubjects() {
  const cacheKey = `${TAXONOMY_CACHE_PREFIX}subjects`;

  return ttlCache.getOrSet(cacheKey, TAXONOMY_TTL_MS, async () => {
    return db.query.curriculumSubjects.findMany({
      orderBy: (subjects, { asc: qAsc }) => [qAsc(subjects.sortOrder), qAsc(subjects.name)],
    });
  });
}

export async function updateSubject(id: string, body: UpdateSubjectBody) {
  const [row] = await db
    .update(curriculumSubjects)
    .set({
      ...(body.name !== undefined ? { name: body.name.trim() } : {}),
      ...(body.slug !== undefined ? { slug: body.slug } : {}),
      ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
      ...(body.sortOrder !== undefined ? { sortOrder: body.sortOrder } : {}),
      updatedAt: new Date(),
    })
    .where(eq(curriculumSubjects.id, id))
    .returning();

  if (!row) throw AppError.notFound('Subject not found.');
  invalidateTaxonomyCache();
  return row;
}

export async function createTopic(body: CreateTopicBody) {
  const subject = await db.query.curriculumSubjects.findFirst({
    where: eq(curriculumSubjects.id, body.subjectId),
    columns: { id: true },
  });
  if (!subject) throw AppError.badRequest('Invalid subjectId.');

  const [existingTopic] = await db
    .select({ id: curriculumTopics.id })
    .from(curriculumTopics)
    .where(
      and(
        eq(curriculumTopics.subjectId, body.subjectId),
        eq(curriculumTopics.grade, body.grade),
        eq(curriculumTopics.name, body.name.trim()),
      ),
    )
    .limit(1);

  if (existingTopic) {
    throw AppError.conflict('A topic with this name already exists for this subject and grade.');
  }

  const [row] = await db
    .insert(curriculumTopics)
    .values({
      subjectId: body.subjectId,
      grade: body.grade,
      name: body.name.trim(),
      sortOrder: body.sortOrder ?? 0,
    })
    .returning();

  invalidateTaxonomyCache();

  return row;
}

export async function listTopics(q: ListTopicsQuery) {
  const conditions: SQL[] = [];
  if (q.subjectId) conditions.push(eq(curriculumTopics.subjectId, q.subjectId));
  if (q.grade) conditions.push(eq(curriculumTopics.grade, q.grade));
  const includeInactive = q.includeInactive === true || q.includeInactive === 'true';
  if (!includeInactive) conditions.push(eq(curriculumTopics.isActive, true));

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const cacheKey = `${TAXONOMY_CACHE_PREFIX}topics:${q.subjectId ?? 'any'}:${q.grade ?? 'any'}:${includeInactive ? 'all' : 'active'}`;

  return ttlCache.getOrSet(cacheKey, TAXONOMY_TTL_MS, async () => {
    return db.query.curriculumTopics.findMany({
      where,
      orderBy: (topics, { asc: qAsc }) => [qAsc(topics.sortOrder), qAsc(topics.name)],
    });
  });
}

export async function updateTopic(id: string, body: UpdateTopicBody) {
  const nextName = body.name?.trim();
  const [row] = await db
    .update(curriculumTopics)
    .set({
      ...(nextName !== undefined ? { name: nextName } : {}),
      ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
      ...(body.sortOrder !== undefined ? { sortOrder: body.sortOrder } : {}),
      updatedAt: new Date(),
    })
    .where(eq(curriculumTopics.id, id))
    .returning();

  if (!row) throw AppError.notFound('Topic not found.');
  invalidateTaxonomyCache();
  return row;
}

// ─── Get single document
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

// ─── Retry ingestion
export async function retryDocument(id: string, opts: RetryBody) {
  const doc = await getDocumentById(id);
  if (!doc) return { found: false as const };
  if (doc.pipelineStep === 'done') return { found: true as const, alreadyDone: true as const };

  // Reset status
  await db
    .update(curriculumDocuments)
    .set({
      pipelineStep: 'queued',
      errorMessage: null,
      updatedAt: new Date(),
    })
    .where(eq(curriculumDocuments.id, id));

  // Delete old chunks before retry. Use FK-fallback for legacy schema states.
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
      contentType: doc.contentType as string,
      subjectId: doc.subjectId,
      topicId: doc.topicId,
      skipQa: opts.skipQa === true || opts.skipQa === 'true',
    },
    tmpDir,
  );

  return { found: true as const, alreadyDone: false as const };
}

// ─── Delete document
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

  // DB cascade handles chunks + derived QA
  await db.delete(curriculumDocuments).where(eq(curriculumDocuments.id, id));
  return doc;
}

// ─── Internal helper ─────────────────────────────────────────────────────────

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
