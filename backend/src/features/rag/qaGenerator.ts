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

import { generateText, embedMany } from 'ai';
import { textModel, embeddingModel } from './models.ts';
import { z } from 'zod';
import { eq, inArray, type InferInsertModel } from 'drizzle-orm';
import db from '../../db/client.ts';
import { curriculumChunks, syntheticQaPairs } from '../../db/schema.ts';

type QaInsert = InferInsertModel<typeof syntheticQaPairs>;

const QaPairSchema = z.object({
  question: z.string().describe('A clear, grade-appropriate question in English'),
  idealAnswer: z.string().describe('The ideal student answer, without unnecessary padding'),
  bloomsLevel: z
    .number()
    .int()
    .min(1)
    .max(6)
    .describe('1=Remember 2=Understand 3=Apply 4=Analyze 5=Evaluate 6=Create'),
});

const QaBatchSchema = z.object({
  pairs: z.array(QaPairSchema).min(1).max(5),
});

// ─── Config ──────────────────────────────────────────────────────────────────

const QA_PER_CHUNK = 3; // number of QA pairs to generate per chunk
const GRADE_BLOOMS_MAP: Record<number, number[]> = {
  4: [1, 2], // Remember + Understand
  5: [1, 2, 3],
  6: [2, 3],
  7: [2, 3, 4],
  8: [3, 4],
  9: [3, 4, 5],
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

function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fencedMatch?.[1]) {
    return fencedMatch[1].trim();
  }

  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }

  return trimmed;
}

function parseQaBatch(raw: string): z.infer<typeof QaBatchSchema> {
  const candidate = extractJsonText(raw);
  const parsed = JSON.parse(candidate) as unknown;
  return QaBatchSchema.parse(parsed);
}

// ─── Main export ─────────────────────────────────────────────────────────────

export interface QaGenerationOptions {
  /** Process only chunks that do not yet have QA pairs. Default: true */
  skipExisting?: boolean;
  /** Limit to specific grade (useful for incremental runs). Optional. */
  grade?: number;
}

export interface QaGenerationStats {
  chunksSeen: number;
  chunksEligible: number;
  chunksSkippedExisting: number;
  chunksSkippedShort: number;
  chunksFailed: number;
  qaRowsInserted: number;
  status: 'complete' | 'partial' | 'failed' | 'no_eligible_chunks';
}

/**
 * Generate synthetic QA pairs for all eligible curriculum chunks
 * and persist them to `synthetic_qa_pairs`.
 */
export async function generateQaPairsForDocument(
  documentId: string,
  opts: QaGenerationOptions = {},
): Promise<QaGenerationStats> {
  const { skipExisting = true } = opts;

  // Fetch all chunks for this document
  const chunks = await db
    .select()
    .from(curriculumChunks)
    .where(eq(curriculumChunks.documentId, documentId));

  if (chunks.length === 0) {
    return {
      chunksSeen: 0,
      chunksEligible: 0,
      chunksSkippedExisting: 0,
      chunksSkippedShort: 0,
      chunksFailed: 0,
      qaRowsInserted: 0,
      status: 'no_eligible_chunks',
    };
  }

  // Prefetch existing QA chunk IDs once to avoid per-chunk N+1 checks.
  const existingChunkIds = new Set<string>();
  if (skipExisting) {
    const chunkIds = chunks.map((c) => c.id);
    const existing = await db
      .select({ chunkId: syntheticQaPairs.chunkId })
      .from(syntheticQaPairs)
      .where(inArray(syntheticQaPairs.chunkId, chunkIds));

    for (const row of existing) existingChunkIds.add(row.chunkId);
  }

  let totalGenerated = 0;
  let chunksEligible = 0;
  let chunksSkippedExisting = 0;
  let chunksSkippedShort = 0;
  let chunksFailed = 0;

  for (const chunk of chunks) {
    // Skip if QA pairs already exist for this chunk (idempotency)
    if (skipExisting && existingChunkIds.has(chunk.id)) {
      chunksSkippedExisting++;
      continue;
    }

    // Skip chunks that are too short to be meaningful
    if ((chunk.tokenCount ?? 0) < 30) {
      chunksSkippedShort++;
      continue;
    }

    chunksEligible++;

    const blooms = bloomsGuidance(chunk.grade);

    // Generate QA pairs using plain text JSON output for provider compatibility.
    let result: z.infer<typeof QaBatchSchema>;
    try {
      const { text } = await generateText({
        model: textModel,
        prompt: `
You are a CBC curriculum specialist creating original revision questions for Grade ${chunk.grade} learners.

CURRICULUM CHUNK (your authoritative source):
---
${chunk.chunkText}
---

Topic ID: ${chunk.topicId}

Generate exactly ${QA_PER_CHUNK} original question-answer pairs.

RULES:
1. Questions must be answerable from the chunk text — do not invent facts.
2. Use Kenyan contexts in examples (shamba, matatu, sukuma wiki, etc.).
3. NEVER reproduce copyrighted textbook sentences. Rephrase all content.
4. Target Bloom's levels for this grade: ${blooms}.
5. Each question must target a DIFFERENT Bloom's level.
6. Answers should be concise (2-4 sentences) and grade-appropriate.

Return ONLY valid JSON, no prose, no markdown, no code fences.
Required shape:
{
  "pairs": [
    {
      "question": "...",
      "idealAnswer": "...",
      "bloomsLevel": 1
    }
  ]
}
        `.trim(),
      });

      result = parseQaBatch(text);
      if (result.pairs.length < QA_PER_CHUNK) {
        throw new Error(
          `Model returned too few QA pairs for chunk ${chunk.id}: expected ${QA_PER_CHUNK}, got ${result.pairs.length}`,
        );
      }
      if (result.pairs.length > QA_PER_CHUNK) {
        result = {
          pairs: result.pairs.slice(0, QA_PER_CHUNK),
        };
      }
    } catch (err) {
      console.error(`[qaGenerator] Failed for chunk ${chunk.id}:`, err);
      chunksFailed++;
      continue;
    }

    // Batch-embed all questions in a single API call (instead of N calls)
    const questions = result.pairs.map((p) => p.question);
    let questionEmbeddings: number[][] = [];
    try {
      const { embeddings } = await embedMany({
        model: embeddingModel,
        values: questions,
        providerOptions: {
          cohere: {
            inputType: 'search_document',
            outputDimension: 1024,
          },
        },
      });
      questionEmbeddings = embeddings.map((embedding) => {
        if (embedding.length !== 1024) {
          console.warn(
            `[qaGenerator] Unexpected embedding length ${embedding.length}; expected 1024. Storing QA without question embedding.`,
          );
          return [];
        }
        return embedding;
      });
    } catch {
      // Non-fatal: store without embeddings, deduplication won't work but QA is still usable
      questionEmbeddings = questions.map(() => []);
    }

    const rows: QaInsert[] = result.pairs.map((pair, i) => ({
      chunkId: chunk.id,
      grade: chunk.grade,
      subjectId: chunk.subjectId,
      topicId: chunk.topicId,
      contentType: chunk.contentType,
      question: pair.question,
      idealAnswer: pair.idealAnswer,
      bloomsLevel: pair.bloomsLevel,
      questionEmbedding:
        questionEmbeddings[i]!.length > 0 ? (questionEmbeddings[i] as number[]) : undefined,
    }));

    if (rows.length > 0) {
      await db.insert(syntheticQaPairs).values(rows);
      totalGenerated += rows.length;
    }
  }

  const status: QaGenerationStats['status'] =
    chunksEligible === 0
      ? 'no_eligible_chunks'
      : totalGenerated === 0
        ? 'failed'
        : chunksFailed > 0
          ? 'partial'
          : 'complete';

  return {
    chunksSeen: chunks.length,
    chunksEligible,
    chunksSkippedExisting,
    chunksSkippedShort,
    chunksFailed,
    qaRowsInserted: totalGenerated,
    status,
  };
}
