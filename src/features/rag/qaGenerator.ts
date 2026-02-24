/**
 * qaGenerator.ts
 *
 * Generates synthetic CBC-aligned question-answer pairs from curriculum chunks.
 *
 * These QA pairs are:
 *  - 100% original (AI-generated, not copied from textbooks)
 *  - Grounded in the KICD syllabus chunk as the authoritative anchor
 *  - Tagged with Bloom's Taxonomy level for adaptive drill routing
 *  - Stored in `synthetic_qa_pairs` for the assessment / practice engine
 *
 * Run this AFTER embedding is complete for a document batch.
 */

import { generateText, Output, embedMany } from 'ai';
import { textModel, embeddingModel } from './models.js';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import db from '../../db/client.js';
import { curriculumChunks, syntheticQaPairs } from '../../db/schema.js';
import type {  InferInsertModel } from 'drizzle-orm';

type QaInsert = InferInsertModel<typeof syntheticQaPairs>;

const QaPairSchema = z.object({
  question:    z.string().describe('A clear, grade-appropriate question in English'),
  idealAnswer: z.string().describe('The ideal student answer, without unnecessary padding'),
  bloomsLevel: z.number().int().min(1).max(6).describe(
    '1=Remember 2=Understand 3=Apply 4=Analyze 5=Evaluate 6=Create',
  ),
});

const QaBatchSchema = z.object({
  pairs: z.array(QaPairSchema).min(1).max(5),
});

// ─── Config ──────────────────────────────────────────────────────────────────

const QA_PER_CHUNK = 3;   // number of QA pairs to generate per chunk
const GRADE_BLOOMS_MAP: Record<number, number[]> = {
  4:  [1, 2],        // Remember + Understand
  5:  [1, 2, 3],
  6:  [2, 3],
  7:  [2, 3, 4],
  8:  [3, 4],
  9:  [3, 4, 5],
  10: [4, 5, 6],
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function bloomsGuidance(grade: number): string {
  const levels = GRADE_BLOOMS_MAP[grade] ?? [2, 3];
  const descriptions: Record<number, string> = {
    1: 'Remember (recall facts)',
    2: 'Understand (explain in own words)',
    3: 'Apply (use knowledge in a new scenario)',
    4: 'Analyze (break down, compare, contrast)',
    5: 'Evaluate (judge, assess, justify)',
    6: 'Create (design, construct, propose)',
  };
  return levels.map((l) => descriptions[l]).join(', ');
}

// ─── Main export ─────────────────────────────────────────────────────────────

export interface QaGenerationOptions {
  /** Process only chunks that do not yet have QA pairs. Default: true */
  skipExisting?: boolean;
  /** Limit to specific grade (useful for incremental runs). Optional. */
  grade?: number;
  /** Limit to specific subject. Optional. */
  subject?: string;
}

/**
 * Generate synthetic QA pairs for all eligible curriculum chunks
 * and persist them to `synthetic_qa_pairs`.
 */
export async function generateQaPairsForDocument(
  documentId: string,
  opts: QaGenerationOptions = {},
): Promise<number> {
  const { skipExisting = true } = opts;

  // Fetch all chunks for this document
  const chunks = await db
    .select()
    .from(curriculumChunks)
    .where(eq(curriculumChunks.documentId, documentId));

  let totalGenerated = 0;

  for (const chunk of chunks) {
    // Skip if QA pairs already exist for this chunk (idempotency)
    if (skipExisting) {
      const existing = await db
        .select({ id: syntheticQaPairs.id })
        .from(syntheticQaPairs)
        .where(eq(syntheticQaPairs.chunkId, chunk.id))
        .limit(1);
      if (existing.length > 0) continue;
    }

    // Skip chunks that are too short to be meaningful
    if ((chunk.tokenCount ?? 0) < 30) continue;

    const blooms = bloomsGuidance(chunk.grade);

    // Generate QA pairs via structured output
    let result: z.infer<typeof QaBatchSchema>;
    try {
      const { output } = await generateText({
        model: textModel,
        output: Output.object({ schema: QaBatchSchema }),
        prompt: `
You are a CBC curriculum specialist creating original revision questions for Grade ${chunk.grade} ${chunk.subject}.

CURRICULUM CHUNK (your authoritative source):
---
${chunk.chunkText}
---

${chunk.sectionHeading ? `Section: ${chunk.sectionHeading}` : ''}
${chunk.subStrand ? `Sub-Strand: ${chunk.subStrand}` : ''}

Generate exactly ${QA_PER_CHUNK} original question-answer pairs.

RULES:
1. Questions must be answerable from the chunk text — do not invent facts.
2. Use Kenyan contexts in examples (shamba, matatu, sukuma wiki, etc.).
3. NEVER reproduce copyrighted textbook sentences. Rephrase all content.
4. Target Bloom's levels for this grade: ${blooms}.
5. Each question must target a DIFFERENT Bloom's level.
6. Answers should be concise (2-4 sentences) and grade-appropriate.
        `.trim(),
      });
      result = output!;
    } catch (err) {
      console.error(`[qaGenerator] Failed for chunk ${chunk.id}:`, err);
      continue;
    }

    // Batch-embed all questions in a single API call (instead of N calls)
    const questions = result.pairs.map((p) => p.question);
    let questionEmbeddings: number[][] = [];
    try {
      const { embeddings } = await embedMany({
        model: embeddingModel,
        values: questions,
      });
      questionEmbeddings = embeddings;
    } catch {
      // Non-fatal: store without embeddings, deduplication won't work but QA is still usable
      questionEmbeddings = questions.map(() => []);
    }

    const rows: QaInsert[] = result.pairs.map((pair, i) => ({
      chunkId:           chunk.id,
      grade:             chunk.grade,
      subject:           chunk.subject,
      contentType:       chunk.contentType,
      strand:            chunk.strand,
      subStrand:         chunk.subStrand,
      question:          pair.question,
      idealAnswer:       pair.idealAnswer,
      bloomsLevel:       pair.bloomsLevel,
      questionEmbedding: questionEmbeddings[i]!.length > 0
        ? (questionEmbeddings[i] as number[])
        : undefined,
    }));

    if (rows.length > 0) {
      await db.insert(syntheticQaPairs).values(rows);
      totalGenerated += rows.length;
      console.log(
        `[qaGenerator] chunk=${chunk.id} grade=${chunk.grade} subject=${chunk.subject} ` +
        `+${rows.length} QA pairs`,
      );
    }
  }

  return totalGenerated;
}
