/**
 * embedder.ts
 *
 * Writes text chunks AND captioned-image chunks to `curriculum_chunks`
 * with Cohere embed-multilingual-v3.0 vectors (1024-dim).
 *
 * For image chunks: the VLM-generated caption is embedded as text, and a
 * linked row in `curriculum_images` stores the raw image metadata.
 * This keeps ONE unified vector space — all chunks (text + image) are
 * searchable with the same cosine-similarity query.
 *
 * Handles:
 *  - Batching (max 100 per embed request)
 *  - Rate-limit backoff (exponential retry)
 *  - Upsert semantics (deletes old chunks for the document before re-insert)
 */

import { embedMany } from 'ai';
import { embeddingModel } from './models.js';
import { eq } from 'drizzle-orm';
import db from '../../db/client.js';
import { curriculumChunks, curriculumDocuments, curriculumImages } from '../../db/schema.js';
import type { TextChunk } from './pdfChunker.js';
import type { CaptionedImage } from './imageCaptioner.js';
import type { InferInsertModel } from 'drizzle-orm';

type ChunkInsert = InferInsertModel<typeof curriculumChunks>;
type ImageInsert = InferInsertModel<typeof curriculumImages>;

const EMBED_BATCH_SIZE    = 50;     // chunks per Cohere embed request
                                    // 50 × ~300 tokens avg = ~15K tokens/batch
                                    // Cohere trial cap: 100K tokens/min → max ~5 batches/min
const INTER_BATCH_DELAY   = 12_000; // ms between embed batches (keeps us under 100K TPM)
const DB_INSERT_BATCH     = 20;     // rows per INSERT — keeps query <~150KB (1024-dim vectors are ~7KB each)
const RETRY_LIMIT         = 3;
const RETRY_DELAY_MS      = 61_000; // 61s — wait out the full 1-minute rate limit window on 429

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function embedBatch(texts: string[]): Promise<number[][]> {
  let attempt = 0;
  while (attempt < RETRY_LIMIT) {
    try {
      const { embeddings } = await embedMany({
        model: embeddingModel,
        values: texts,
      });
      return embeddings;
    } catch (err: unknown) {
      attempt++;
      if (attempt >= RETRY_LIMIT) throw err;
      const delay = RETRY_DELAY_MS * 2 ** (attempt - 1);
      console.warn(`[embedder] Retrying batch (attempt ${attempt}) in ${delay}ms…`);
      await sleep(delay);
    }
  }
  throw new Error('[embedder] Exceeded retry limit');
}

function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

// ─── Main export ─────────────────────────────────────────────────────────────

export interface EmbedResult {
  documentId: string;
  textChunksWritten: number;
  imageChunksWritten: number;
}

/**
 * Embed and persist text chunks + captioned image chunks for a single document.
 *
 * @param documentId   UUID from `curriculum_documents`
 * @param docMeta      Denormalised metadata (grade, subject, contentType, term, year)
 * @param textChunks   Text chunks from pdfChunker
 * @param captionedImages  Captioned images from imageCaptioner (may be empty)
 */
export async function embedAndStoreChunks(
  documentId: string,
  docMeta: Pick<ChunkInsert, 'grade' | 'subject' | 'contentType' | 'term' | 'year'>,
  textChunks: TextChunk[],
  captionedImages: CaptionedImage[] = [],
): Promise<EmbedResult> {
  // Delete existing chunks + images for this document (safe re-run)
  // Chunks first — they reference images via imageId
  await db.delete(curriculumChunks).where(eq(curriculumChunks.documentId, documentId));
  await db.delete(curriculumImages).where(eq(curriculumImages.documentId, documentId));

  let textWritten = 0;
  let imageWritten = 0;

  // ── 1. Embed & store text chunks ────────────────────────────────────────
  for (let batchStart = 0; batchStart < textChunks.length; batchStart += EMBED_BATCH_SIZE) {
    const batch = textChunks.slice(batchStart, batchStart + EMBED_BATCH_SIZE);
    const texts = batch.map((c) => c.chunkText);
    const embeddings = await embedBatch(texts);

    const rows: ChunkInsert[] = batch.map((chunk, i) => ({
      documentId,
      grade:          docMeta.grade,
      subject:        docMeta.subject,
      contentType:    docMeta.contentType,
      term:           docMeta.term,
      year:           docMeta.year,
      chunkIndex:     chunk.chunkIndex,
      chunkType:      chunk.chunkType ?? 'text',
      chunkText:      chunk.chunkText,
      tokenCount:     chunk.tokenCount,
      sectionHeading: chunk.sectionHeading,
      strand:         chunk.strand,
      subStrand:      chunk.subStrand,
      embedding:      embeddings[i] as number[],
    }));

    // Insert in small batches to avoid oversized query strings (1024-dim vectors are large)
    for (let i = 0; i < rows.length; i += DB_INSERT_BATCH) {
      await db.insert(curriculumChunks).values(rows.slice(i, i + DB_INSERT_BATCH));
    }
    textWritten += rows.length;

    // Pace API calls — Cohere trial: 100K tokens/min. 12s gap ≈ 5 batches/min max.
    if (batchStart + EMBED_BATCH_SIZE < textChunks.length) {
      await sleep(INTER_BATCH_DELAY);
    }
  }

  // ── 2. Store captioned images and their chunk embeddings ────────────────
  //    Batch-embed ALL image captions in one API call, then insert together.
  if (captionedImages.length > 0) {
    const captions = captionedImages.map((img) => img.caption);
    const captionEmbeddings = await embedBatch(captions);

    // 2a. Bulk-insert all image records at once
    const imageInserts: ImageInsert[] = captionedImages.map((img) => ({
      documentId,
      pageNumber:    img.source.pageNumber,
      imageIndex:    img.source.imageIndex,
      mimeType:      img.source.mimeType,
      widthPx:       img.source.widthPx,
      heightPx:      img.source.heightPx,
      fileSizeBytes: img.source.fileSizeBytes,
      caption:       img.caption,
      tags:          img.tags,
    }));

    const imageRows = await db
      .insert(curriculumImages)
      .values(imageInserts)
      .returning({ id: curriculumImages.id });

    // 2b. Bulk-insert chunk rows linked to the images
    const imageChunkRows: ChunkInsert[] = [];
    for (let i = 0; i < captionedImages.length; i++) {
      const img = captionedImages[i]!;
      const imgRow = imageRows[i];
      if (!imgRow) {
        console.warn(`[embedder] Failed to insert image record for ${img.source.filePath}`);
        continue;
      }

      imageChunkRows.push({
        documentId,
        grade:          docMeta.grade,
        subject:        docMeta.subject,
        contentType:    docMeta.contentType,
        term:           docMeta.term,
        year:           docMeta.year,
        chunkIndex:     textChunks.length + imageWritten,
        chunkType:      'image',
        chunkText:      img.caption,
        tokenCount:     estimateTokens(img.caption),
        sectionHeading: img.source.sectionHeading,
        strand:         img.source.strand,
        subStrand:      img.source.subStrand,
        imageId:        imgRow.id,
        embedding:      captionEmbeddings[i] as number[],
      });
      imageWritten++;
    }

    if (imageChunkRows.length > 0) {
      for (let i = 0; i < imageChunkRows.length; i += DB_INSERT_BATCH) {
        await db.insert(curriculumChunks).values(imageChunkRows.slice(i, i + DB_INSERT_BATCH));
      }
    }
  }

  const totalChunks = textWritten + imageWritten;

  // Update document status
  await db
    .update(curriculumDocuments)
    .set({ embedStatus: 'embedded', chunkCount: totalChunks, updatedAt: new Date() })
    .where(eq(curriculumDocuments.id, documentId));

  console.log(
    `[embedder] doc=${documentId} text=${textWritten} images=${imageWritten} total=${totalChunks}`,
  );

  return { documentId, textChunksWritten: textWritten, imageChunksWritten: imageWritten };
}
