/**
 * embedder.ts — Embeds text chunks into `curriculum_chunks`.
 *
 * Uses contextual enrichment: a metadata prefix is prepended BEFORE embedding
 * so vectors capture full semantic context, while original text is stored in the DB.
 */

import { embedMany } from 'ai';
import { embeddingModel } from './models.ts';
import { eq, inArray, type InferInsertModel } from 'drizzle-orm';
import db from '../../db/client.ts';
import { curriculumChunks, curriculumDocuments, syntheticQaPairs } from '../../db/schema.ts';
import type { TextChunk } from './pdfChunker.ts';
import { logger } from '../../platform/logging/logger.ts';

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

type ChunkInsert = InferInsertModel<typeof curriculumChunks>;
type DocMeta = Pick<ChunkInsert, 'grade' | 'subjectId' | 'topicId' | 'contentType'>;

// ─── Config ──────────────────────────────────────────────────────────────────

const EMBED_BATCH = 50;
const BATCH_DELAY = 12_000;
const DB_BATCH = 20;
const RETRY_LIMIT = 3;
const RETRY_DELAY = 61_000;

/**
 * Builds a contextual prefix for embedding enrichment.
 * The prefix captures curriculum hierarchy so the vector encodes full semantic context.
 */
function buildContextPrefix(
  meta: DocMeta,
  chunk: { strand?: string | null; subStrand?: string | null },
): string {
  const contentLabel = meta.contentType.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  const line1 = `Grade ${meta.grade} | Subject ${meta.subjectId} | Topic ${meta.topicId} | ${contentLabel}`;

  const lines = [line1];
  if (chunk.strand) lines.push(`Strand: ${chunk.strand}`);
  if (chunk.subStrand) lines.push(`Sub-strand: ${chunk.subStrand}`);
  lines.push('---\n');
  return lines.join('\n');
}

/** Embed with exponential-backoff retry. */
async function embedBatch(
  texts: string[],
  inputType: 'search_document' | 'search_query' = 'search_document',
): Promise<number[][]> {
  for (let attempt = 0; attempt < RETRY_LIMIT; attempt++) {
    try {
      const { embeddings } = await embedMany({
        model: embeddingModel,
        values: texts,
        // inputType is required by Cohere embed-v4.0 for correct retrieval.
        // outputDimension must match the schema's vector(1024) column.
        providerOptions: {
          cohere: { inputType, outputDimension: 1024 },
        },
      });
      return embeddings;
    } catch (err) {
      if (attempt + 1 >= RETRY_LIMIT) throw err;
      const delay = RETRY_DELAY * 2 ** attempt;
      logger.warn(
        { attempt: attempt + 1, retryLimit: RETRY_LIMIT, delayMs: delay, err },
        '[embedder] embedding request failed, retrying',
      );
      await sleep(delay);
    }
  }
  throw new Error('[embedder] Exceeded retry limit');
}

/** Insert rows in small batches to avoid oversized queries. */
async function insertBatches(rows: ChunkInsert[]): Promise<void> {
  for (let i = 0; i < rows.length; i += DB_BATCH) {
    const batch = rows.slice(i, i + DB_BATCH);
    try {
      await db.insert(curriculumChunks).values(batch);
    } catch (err) {
      const cause = err instanceof Error && err.cause instanceof Error ? err.cause : err;
      const pgErr = cause as Record<string, string | undefined>;
      const firstEmbedding = batch[0]?.embedding;
      const embeddingDim = Array.isArray(firstEmbedding) ? firstEmbedding.length : 'not-array';
      const rootMsg = pgErr['message'] ?? 'Unknown DB error';
      const detail = pgErr['detail'] ? ` — ${pgErr['detail']}` : '';
      const hint = pgErr['hint'] ? ` (hint: ${pgErr['hint']})` : '';
      const enriched = new Error(
        `[embedder] INSERT batch failed (dim=${embeddingDim}): ${rootMsg}${detail}${hint}`,
      );
      enriched.cause = cause;
      throw enriched;
    }
  }
}

async function purgeDocumentChunks(documentId: string): Promise<void> {
  try {
    await db.delete(curriculumChunks).where(eq(curriculumChunks.documentId, documentId));
    return;
  } catch (err) {
    const cause = err instanceof Error && err.cause instanceof Error ? err.cause : err;
    const pgErr = cause as Record<string, string | undefined>;
    const code = pgErr['code'] ?? '';

    // Fallback for legacy FK setups where QA rows may still block chunk deletion.
    if (code === '23503') {
      const chunkIds = await db
        .select({ id: curriculumChunks.id })
        .from(curriculumChunks)
        .where(eq(curriculumChunks.documentId, documentId));

      if (chunkIds.length > 0) {
        await db
          .delete(syntheticQaPairs)
          .where(inArray(syntheticQaPairs.chunkId, chunkIds.map((row) => row.id)));
      }

      await db.delete(curriculumChunks).where(eq(curriculumChunks.documentId, documentId));
      return;
    }

    const rootMsg = pgErr['message'] ?? 'Unknown DB error';
    const detail = pgErr['detail'] ? ` — ${pgErr['detail']}` : '';
    const hint = pgErr['hint'] ? ` (hint: ${pgErr['hint']})` : '';
    const enriched = new Error(
      `[embedder] Failed to clear existing chunks for doc ${documentId}: ${rootMsg}${detail}${hint}`,
    );
    enriched.cause = cause;
    throw enriched;
  }
}

export interface EmbedResult {
  documentId: string;
  textChunksWritten: number;
}

/**
 * Embed and persist text chunks for a document.
 */
export async function embedAndStoreChunks(
  documentId: string,
  meta: DocMeta,
  textChunks: TextChunk[],
): Promise<EmbedResult> {
  await purgeDocumentChunks(documentId);

  let textWritten = 0;

  // 1. Embed & store text chunks
  for (let i = 0; i < textChunks.length; i += EMBED_BATCH) {
    const batch = textChunks.slice(i, i + EMBED_BATCH);
    const enriched = batch.map((c) => buildContextPrefix(meta, c) + c.chunkText);
    const embeddings = await embedBatch(enriched);

    const rows: ChunkInsert[] = batch.map((chunk, j) => ({
      documentId,
      grade: meta.grade,
      subjectId: meta.subjectId,
      topicId: meta.topicId,
      contentType: meta.contentType,
      chunkIndex: chunk.chunkIndex,
      chunkType: chunk.chunkType ?? 'text',
      chunkText: chunk.chunkText,
      tokenCount: chunk.tokenCount,
      embedding: embeddings[j] as number[],
    }));

    await insertBatches(rows);
    textWritten += rows.length;
    if (i + EMBED_BATCH < textChunks.length) await sleep(BATCH_DELAY);
  }

  const total = textWritten;
  await db
    .update(curriculumDocuments)
    .set({ chunkCount: total, updatedAt: new Date() })
    .where(eq(curriculumDocuments.id, documentId));

  return { documentId, textChunksWritten: textWritten };
}
