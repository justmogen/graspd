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
import { eq, inArray, type InferInsertModel } from 'drizzle-orm';
import db from '../../db/client.ts';
import {
  curriculumChunks,
  curriculumDocuments,
  syntheticQaPairs,
  type curriculumChunks as CurriculumChunkTable,
} from '../../db/schema.ts';
import { chunkPdf } from './pdfChunker.ts';
import { embedAndStoreChunks } from './embedder.ts';
import { generateQaPairsForDocument, type QaGenerationStats } from './qaGenerator.ts';
import { logger } from '../../platform/logging/logger.ts';

type ChunkMeta = Pick<
  InferInsertModel<typeof CurriculumChunkTable>,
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
    logger.error(
      { step, dbErr, message: dbErr instanceof Error ? dbErr.message : String(dbErr) },
      '[ingest-doc] Step update failed',
    );
  }
}

async function rollbackIngestionArtifacts(documentId: string, errorMessage: string): Promise<void> {
  try {
    await db.delete(curriculumChunks).where(eq(curriculumChunks.documentId, documentId));
  } catch (err) {
    const cause = err instanceof Error && err.cause instanceof Error ? err.cause : err;
    const pgErr = cause as Record<string, string | undefined>;
    const code = pgErr['code'] ?? '';

    if (code === '23503') {
      const chunkIds = await db
        .select({ id: curriculumChunks.id })
        .from(curriculumChunks)
        .where(eq(curriculumChunks.documentId, documentId));

      if (chunkIds.length > 0) {
        await db.delete(syntheticQaPairs).where(
          inArray(
            syntheticQaPairs.chunkId,
            chunkIds.map((row) => row.id),
          ),
        );
      }

      await db.delete(curriculumChunks).where(eq(curriculumChunks.documentId, documentId));
    } else {
      const rootMsg = pgErr['message'] ?? 'Unknown DB error during chunk rollback';
      const detail = pgErr['detail'] ? ` — ${pgErr['detail']}` : '';
      const hint = pgErr['hint'] ? ` (hint: ${pgErr['hint']})` : '';
      errorMessage = `${errorMessage} | rollback_cleanup_failed: ${rootMsg}${detail}${hint}`;
    }
  }

  await updateStep(documentId, 'failed', {
    chunkCount: null,
    errorMessage,
  });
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
  qaStats?: QaGenerationStats;
  error?: string;
}

function summarizeQa(stats: QaGenerationStats): string {
  return [
    `status=${stats.status}`,
    `seen=${stats.chunksSeen}`,
    `eligible=${stats.chunksEligible}`,
    `generated=${stats.qaRowsInserted}`,
    `failed=${stats.chunksFailed}`,
    `skipExisting=${stats.chunksSkippedExisting}`,
    `skipShort=${stats.chunksSkippedShort}`,
  ].join(', ');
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
        const qaStats = await generateQaPairsForDocument(documentId);

        if (qaStats.status === 'failed') {
          const errorMessage = `QA generation failed: ${summarizeQa(qaStats)}`;
          await rollbackIngestionArtifacts(documentId, errorMessage);
          if (outputDir) await cleanupDir(outputDir);
          return {
            success: false,
            textChunksWritten: 0,
            qaStats,
            error: errorMessage,
          };
        }

        const warningMessage =
          qaStats.status === 'partial' || qaStats.status === 'no_eligible_chunks'
            ? `QA diagnostics: ${summarizeQa(qaStats)}`
            : null;

        await updateStep(documentId, 'done', {
          errorMessage: warningMessage,
        });

        if (outputDir) await cleanupDir(outputDir);

        return {
          success: true,
          textChunksWritten: embedResult.textChunksWritten,
          qaStats,
        };
      } catch (err) {
        const errorMessage = `QA generation exception: ${err instanceof Error ? err.message : String(err)}`;
        logger.warn({ label, err }, '[ingest-doc] QA generation failed');
        await rollbackIngestionArtifacts(documentId, errorMessage);
        if (outputDir) await cleanupDir(outputDir);
        return {
          success: false,
          textChunksWritten: 0,
          error: errorMessage,
        };
      }
    } else {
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
    logger.error({ label, message, err }, '[ingest-doc] Ingestion failed');

    const storedMessage = message.slice(0, 2000);

    await rollbackIngestionArtifacts(documentId, storedMessage);

    if (outputDir) await cleanupDir(outputDir);

    return {
      success: false,
      textChunksWritten: 0,
      error: message,
    };
  }
}
