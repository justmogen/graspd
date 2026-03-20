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
 * this runs: parse → embed → QA generate.
 *
 * It updates `pipelineStep` at each stage for real-time progress tracking.
 */

import fs from 'fs/promises';
import { eq, type InferInsertModel } from 'drizzle-orm';
import db from '../../db/client.ts';
import { curriculumDocuments, type curriculumChunks } from '../../db/schema.ts';
import { chunkPdf } from './pdfChunker.ts';
import { embedAndStoreChunks } from './embedder.ts';
import { generateQaPairsForDocument } from './qaGenerator.ts';

type ChunkMeta = Pick<
  InferInsertModel<typeof curriculumChunks>,
  'grade' | 'subjectId' | 'topicId' | 'contentType'
>;
type PipelineStep =
  | 'uploading'
  | 'queued'
  | 'parsing'
  | 'chunked'
  | 'embedding'
  | 'qa_generating'
  | 'done'
  | 'failed';

async function cleanupDir(dirPath: string): Promise<void> {
  try {
    await fs.rm(dirPath, { recursive: true, force: true });
  } catch {
    /* best-effort cleanup */
  }
}

async function updateStep(
  documentId: string,
  step: PipelineStep,
  extra: Record<string, unknown> = {},
): Promise<void> {
  try {
    await db
      .update(curriculumDocuments)
      .set({ pipelineStep: step, updatedAt: new Date(), ...extra })
      .where(eq(curriculumDocuments.id, documentId));
  } catch (dbErr) {
    console.error(
      `[ingest-doc] Step update to '${step}' failed:`,
      dbErr instanceof Error ? dbErr.message : dbErr,
    );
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
    subjectId: string;
    topicId: string;
    contentType: string;
  };
  /** Skip QA generation. Default: false. */
  skipQaGen?: boolean | undefined;
}

export interface IngestDocumentResult {
  success: boolean;
  textChunksWritten: number;
  error?: string;
}

export async function ingestSingleDocument(
  opts: IngestDocumentOpts,
): Promise<IngestDocumentResult> {
  const { documentId, absolutePath, meta, skipQaGen } = opts;
  const label = `[ingest-doc:${documentId.slice(0, 8)}]`;

  let outputDir: string | undefined;

  try {
    // ── 1. Parse PDF → LlamaParse → text chunks ──────────────────────────
    await updateStep(documentId, 'parsing');

    const parseResult = await chunkPdf(absolutePath);
    outputDir = parseResult.outputDir;
    const { textChunks } = parseResult;

    await updateStep(documentId, 'chunked', {
      chunkCount: textChunks.length,
    });

    // ── 2. Embed + store text chunks ──────────────────────────────────────
    await updateStep(documentId, 'embedding');

    const embedResult = await embedAndStoreChunks(
      documentId,
      {
        grade: meta.grade,
        subjectId: meta.subjectId,
        topicId: meta.topicId,
        contentType: meta.contentType,
      } as ChunkMeta,
      textChunks,
    );

    await updateStep(documentId, skipQaGen ? 'done' : 'qa_generating');

    // ── 3. Generate synthetic QA pairs ────────────────────────────────────
    if (!skipQaGen) {
      try {
        await generateQaPairsForDocument(documentId);
      } catch (err) {
        // Non-fatal — embedding succeeded, QA gen can be re-run later
        console.warn(`${label} QA GEN WARN:`, err);
      }
      await updateStep(documentId, 'done');
    }

    // ── 4. Clean up temp directory (if any) ──────────────────────────────
    if (outputDir) await cleanupDir(outputDir);

    return {
      success: true,
      textChunksWritten: embedResult.textChunksWritten,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`${label} FAILED:`, message);

    const storedMessage = message.slice(0, 2000);

    // Only reset parseStatus to 'failed' if we never finished parsing.
    await updateStep(documentId, 'failed', {
      errorMessage: storedMessage,
    });

    if (outputDir) await cleanupDir(outputDir);

    return {
      success: false,
      textChunksWritten: 0,
      error: message,
    };
  }
}
