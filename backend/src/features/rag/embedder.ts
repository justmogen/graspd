/**
 * embedder.ts — Embeds text & image chunks into `curriculum_chunks`.
 *
 * Uses contextual enrichment: a metadata prefix is prepended BEFORE embedding
 * so vectors capture full semantic context, while original text is stored in the DB.
 */

import { embedMany } from 'ai';
import { embeddingModel } from './models.ts';
import { eq, type InferInsertModel } from 'drizzle-orm';
import db from '../../db/client.ts';
import { curriculumChunks, curriculumDocuments, curriculumImages } from '../../db/schema.ts';
import { estimateTokens, SUBJECT_LABELS } from './utils.ts';
import type { TextChunk } from './pdfChunker.ts';
import type { CaptionedImage } from './imageCaptioner.ts';

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

type ChunkInsert = InferInsertModel<typeof curriculumChunks>;
type ImageInsert = InferInsertModel<typeof curriculumImages>;
type DocMeta = Pick<ChunkInsert, 'grade' | 'subject' | 'contentType' | 'term' | 'year'>;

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
  const subject = SUBJECT_LABELS[meta.subject] ?? meta.subject;
  const contentLabel = meta.contentType.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  let line1 = `Grade ${meta.grade} | ${subject} | ${contentLabel}`;
  if (meta.term != null) line1 += ` | Term ${meta.term}`;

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
      console.warn(`[embedder] Retry ${attempt + 1}/${RETRY_LIMIT} in ${delay / 1000}s…`);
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

export interface EmbedResult {
  documentId: string;
  textChunksWritten: number;
  imageChunksWritten: number;
}

/**
 * Embed and persist text chunks + captioned image chunks for a document.
 */
export async function embedAndStoreChunks(
  documentId: string,
  meta: DocMeta,
  textChunks: TextChunk[],
  captionedImages: CaptionedImage[] = [],
): Promise<EmbedResult> {
  await db.delete(curriculumChunks).where(eq(curriculumChunks.documentId, documentId));
  await db.delete(curriculumImages).where(eq(curriculumImages.documentId, documentId));

  let textWritten = 0;
  let imageWritten = 0;

  // 1. Embed & store text chunks
  for (let i = 0; i < textChunks.length; i += EMBED_BATCH) {
    const batch = textChunks.slice(i, i + EMBED_BATCH);
    const enriched = batch.map((c) => buildContextPrefix(meta, c) + c.chunkText);
    const embeddings = await embedBatch(enriched);

    const rows: ChunkInsert[] = batch.map((chunk, j) => ({
      documentId,
      grade: meta.grade,
      subject: meta.subject,
      contentType: meta.contentType,
      term: meta.term,
      year: meta.year,
      chunkIndex: chunk.chunkIndex,
      chunkType: chunk.chunkType ?? 'text',
      chunkText: chunk.chunkText,
      tokenCount: chunk.tokenCount,
      sectionHeading: chunk.sectionHeading,
      strand: chunk.strand,
      subStrand: chunk.subStrand,
      embedding: embeddings[j] as number[],
    }));

    await insertBatches(rows);
    textWritten += rows.length;
    if (i + EMBED_BATCH < textChunks.length) await sleep(BATCH_DELAY);
  }

  // 2. Store captioned images and their chunk embeddings
  if (captionedImages.length > 0) {
    const enriched = captionedImages.map(
      (img) => buildContextPrefix(meta, img.source) + img.caption,
    );
    const embeds = await embedBatch(enriched);

    const imgInserts: ImageInsert[] = captionedImages.map((img) => ({
      documentId,
      pageNumber: img.source.pageNumber,
      imageIndex: img.source.imageIndex,
      mimeType: img.source.mimeType,
      widthPx: img.source.widthPx,
      heightPx: img.source.heightPx,
      fileSizeBytes: img.source.fileSizeBytes,
      caption: img.caption,
      tags: img.tags,
    }));

    const imgRows = await db
      .insert(curriculumImages)
      .values(imgInserts)
      .returning({ id: curriculumImages.id });

    const chunkRows: ChunkInsert[] = [];
    for (let i = 0; i < captionedImages.length; i++) {
      const img = captionedImages[i]!;
      const row = imgRows[i];
      if (!row) continue;

      chunkRows.push({
        documentId,
        grade: meta.grade,
        subject: meta.subject,
        contentType: meta.contentType,
        term: meta.term,
        year: meta.year,
        chunkIndex: textChunks.length + imageWritten,
        chunkType: 'image',
        chunkText: img.caption,
        tokenCount: estimateTokens(img.caption),
        sectionHeading: img.source.sectionHeading,
        strand: img.source.strand,
        subStrand: img.source.subStrand,
        imageId: row.id,
        embedding: embeds[i] as number[],
      });
      imageWritten++;
    }

    if (chunkRows.length > 0) await insertBatches(chunkRows);
  }

  const total = textWritten + imageWritten;
  await db
    .update(curriculumDocuments)
    .set({ embedStatus: 'embedded', chunkCount: total, updatedAt: new Date() })
    .where(eq(curriculumDocuments.id, documentId));

  console.log(
    `[embedder] doc=${documentId} text=${textWritten} img=${imageWritten} total=${total}`,
  );
  return { documentId, textChunksWritten: textWritten, imageChunksWritten: imageWritten };
}
