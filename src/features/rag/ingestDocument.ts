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
import { extractErrorChain, extractRootCause, extractPgErrorDetails } from './utils.js';
import type { InferInsertModel } from 'drizzle-orm';
import type { curriculumChunks } from '../../db/schema.js';

// ─── Helpers ─────────────────────────────────────────────────────────────────

type ChunkMeta = Pick<InferInsertModel<typeof curriculumChunks>, 'grade' | 'subject' | 'contentType' | 'term' | 'year'>;
type PipelineStep = 'uploading' | 'queued' | 'parsing' | 'chunked' | 'captioning' | 'embedding' | 'qa_generating' | 'done' | 'failed';

async function cleanupDir(dirPath: string): Promise<void> {
  try { await fs.rm(dirPath, { recursive: true, force: true }); }
  catch { /* best-effort cleanup */ }
}

async function updateStep(documentId: string, step: PipelineStep, extra: Record<string, unknown> = {}): Promise<void> {
  try {
    await db.update(curriculumDocuments)
      .set({ pipelineStep: step, updatedAt: new Date(), ...extra })
      .where(eq(curriculumDocuments.id, documentId));
  } catch (dbErr) {
    console.error(`[ingest-doc] Step update to '${step}' failed:`, extractErrorChain(dbErr));
  }
}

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
  // Track whether we failed during (or before) parsing so the catch block
  // can preserve parseStatus:'parsed' when the crash happened post-parse.
  let parsedSuccessfully = false;

  try {
    // ── 1. Parse PDF → LlamaParse → text chunks ──────────────────────────
    await updateStep(documentId, 'parsing');

    const parseResult = await chunkPdf(absolutePath);
    outputDir = parseResult.outputDir;
    const { textChunks, images } = parseResult;

    await updateStep(documentId, 'chunked', {
      parseStatus: 'parsed',
      chunkCount: textChunks.length,
    });
    parsedSuccessfully = true;
    console.log(`${label} CHUNKED: ${textChunks.length} text + ${images.length} images`);

    // ── 2. Caption extracted images via VLM ───────────────────────────────
    let captionedImages: Awaited<ReturnType<typeof captionAllImages>> = [];
    if (!skipImages && images.length > 0) {
      await updateStep(documentId, 'captioning');
      try {
        captionedImages = await captionAllImages(images);
      } catch (err) {
        // Non-fatal: text chunks still get embedded, images are skipped
        console.warn(`${label} CAPTION WARN:`, err);
      }
    }

    // ── 3. Embed + store text chunks and image chunks ─────────────────────
    await updateStep(documentId, 'embedding');
    const total = textChunks.length + captionedImages.length;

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
      try {
        const qaCount = await generateQaPairsForDocument(documentId);
      } catch (err) {
        // Non-fatal — embedding succeeded, QA gen can be re-run later
        console.warn(`${label} QA GEN WARN:`, err);
      }
      await updateStep(documentId, 'done');
    }

    // ── 5. Clean up temp directory (if any) ──────────────────────────────
    if (outputDir) await cleanupDir(outputDir);

    console.log(`${label} DONE`);
    return {
      success: true,
      textChunksWritten: embedResult.textChunksWritten,
      imageChunksWritten: embedResult.imageChunksWritten,
    };
  } catch (err) {
    const fullChain = extractErrorChain(err);
    const rootCause = extractRootCause(err);
    console.error(`${label} FAILED: ${fullChain}`);

    // Store only the root cause in the DB — the SQL query text would otherwise
    // consume the entire 2000-char budget and hide the real PostgreSQL error.
    // Use extractPgErrorDetails to capture pg code/detail/hint/column fields.
    const pgDetails = extractPgErrorDetails(err);
    const storedMessage = pgDetails.length > 2000 ? pgDetails.slice(0, 1997) + '…' : pgDetails;

    // Only reset parseStatus to 'failed' if we never finished parsing.
    // If parsing succeeded but embedding/QA failed, parseStatus stays 'parsed'.
    await updateStep(documentId, 'failed', {
      ...(parsedSuccessfully ? {} : { parseStatus: 'failed' as const }),
      errorMessage: storedMessage,
    });

    if (outputDir) await cleanupDir(outputDir);

    return {
      success: false,
      textChunksWritten: 0,
      imageChunksWritten: 0,
      error: rootCause,
    };
  }
}
