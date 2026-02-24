/**
 * ingestDocument.ts
 *
 * Reusable single-document ingestion function.
 *
 * Called from:
 *   1. The admin upload route (POST /api/admin/upload)
 *   2. The admin retry route (POST /api/admin/documents/:id/retry)
 *   3. A future Colab worker polling for 'queued' documents
 *
 * Given a documentId that already exists in `curriculum_documents`,
 * this runs: parse → caption images → embed → QA generate.
 *
 * It updates `pipelineStep` at each stage for real-time progress tracking.
 */

import fs from 'fs/promises';
import { eq } from 'drizzle-orm';
import db from '../../db/client.js';
import { curriculumDocuments } from '../../db/schema.js';
import { chunkPdf } from './pdfChunker.js';
import { captionAllImages } from './imageCaptioner.js';
import { embedAndStoreChunks } from './embedder.js';
import { generateQaPairsForDocument } from './qaGenerator.js';

// ─── Helpers ─────────────────────────────────────────────────────────────────

async function cleanupDir(dirPath: string): Promise<void> {
  try {
    await fs.rm(dirPath, { recursive: true, force: true });
  } catch {
    console.warn(`[ingest-doc] Could not clean up temp dir: ${dirPath}`);
  }
}

async function updateStep(
  documentId: string,
  step: 'uploading' | 'queued' | 'parsing' | 'chunked' | 'captioning' | 'embedding' | 'qa_generating' | 'done' | 'failed',
  extra: Record<string, unknown> = {},
): Promise<void> {
  await db
    .update(curriculumDocuments)
    .set({ pipelineStep: step, updatedAt: new Date(), ...extra })
    .where(eq(curriculumDocuments.id, documentId));
}

// ─── Types ───────────────────────────────────────────────────────────────────

import type { InferInsertModel } from 'drizzle-orm';
import type { curriculumChunks } from '../../db/schema.js';

type ChunkMeta = Pick<InferInsertModel<typeof curriculumChunks>, 'grade' | 'subject' | 'contentType' | 'term' | 'year'>;

export interface IngestDocumentOpts {
  /** UUID of the curriculum_documents row (must already exist). */
  documentId: string;
  /** Absolute path to the PDF file on disk. */
  absolutePath: string;
  /** Curriculum metadata for the document. */
  meta: {
    grade: number;
    subject: string;
    contentType: string;
    term?: number | null | undefined;
    year?: number | null | undefined;
  };
  /** Skip QA generation. Default: false. */
  skipQaGen?: boolean | undefined;
  /** Skip image captioning. Default: false. */
  skipImages?: boolean | undefined;
}

export interface IngestDocumentResult {
  success: boolean;
  textChunksWritten: number;
  imageChunksWritten: number;
  error?: string;
}

// ─── Main export ─────────────────────────────────────────────────────────────

export async function ingestSingleDocument(
  opts: IngestDocumentOpts,
): Promise<IngestDocumentResult> {
  const { documentId, absolutePath, meta, skipQaGen, skipImages } = opts;
  const label = `[ingest-doc:${documentId.slice(0, 8)}]`;

  let outputDir: string | undefined;

  try {
    // ── 1. Parse PDF → Docling → text chunks + images ─────────────────────
    await updateStep(documentId, 'parsing');
    console.log(`${label} PARSING: ${absolutePath}`);

    const parseResult = await chunkPdf(absolutePath);
    outputDir = parseResult.outputDir;
    const { textChunks, images } = parseResult;

    await updateStep(documentId, 'chunked', {
      parseStatus: 'parsed',
      chunkCount: textChunks.length,
    });
    console.log(`${label} CHUNKED: ${textChunks.length} text + ${images.length} images`);

    // ── 2. Caption extracted images via VLM ───────────────────────────────
    let captionedImages: Awaited<ReturnType<typeof captionAllImages>> = [];
    if (!skipImages && images.length > 0) {
      await updateStep(documentId, 'captioning');
      console.log(`${label} CAPTIONING: ${images.length} images`);
      try {
        captionedImages = await captionAllImages(images);
        console.log(`${label} Captioned ${captionedImages.length}/${images.length} images`);
      } catch (err) {
        // Non-fatal: text chunks still get embedded, images are skipped
        console.warn(`${label} CAPTION WARN:`, err);
      }
    }

    // ── 3. Embed + store text chunks and image chunks ─────────────────────
    await updateStep(documentId, 'embedding');
    const total = textChunks.length + captionedImages.length;
    console.log(`${label} EMBEDDING: ${total} chunks`);

    const embedResult = await embedAndStoreChunks(
      documentId,
      {
        grade:       meta.grade,
        subject:     meta.subject,
        contentType: meta.contentType,
        term:        meta.term ?? undefined,
        year:        meta.year ?? undefined,
      } as ChunkMeta,
      textChunks,
      captionedImages,
    );

    await updateStep(documentId, skipQaGen ? 'done' : 'qa_generating', {
      embedStatus: 'embedded',
    });

    // ── 4. Generate synthetic QA pairs ────────────────────────────────────
    if (!skipQaGen) {
      console.log(`${label} QA GEN`);
      try {
        const qaCount = await generateQaPairsForDocument(documentId);
        console.log(`${label} QA GEN done: +${qaCount} pairs`);
      } catch (err) {
        // Non-fatal — embedding succeeded, QA gen can be re-run later
        console.warn(`${label} QA GEN WARN:`, err);
      }
      await updateStep(documentId, 'done');
    }

    // ── 5. Clean up Docling temp directory ────────────────────────────────
    if (outputDir) await cleanupDir(outputDir);

    console.log(`${label} DONE`);
    return {
      success: true,
      textChunksWritten: embedResult.textChunksWritten,
      imageChunksWritten: embedResult.imageChunksWritten,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`${label} FAILED:`, message);

    await updateStep(documentId, 'failed', {
      parseStatus: 'failed',
      errorMessage: message,
    });

    if (outputDir) await cleanupDir(outputDir);

    return {
      success: false,
      textChunksWritten: 0,
      imageChunksWritten: 0,
      error: message,
    };
  }
}
