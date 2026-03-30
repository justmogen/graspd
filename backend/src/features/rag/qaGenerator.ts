import { generateText, embedMany } from 'ai';
import { textModel, embeddingModel } from './models.ts';
import { z } from 'zod';
import { eq, inArray, type InferInsertModel } from 'drizzle-orm';
import db from '../../db/client.ts';
import { curriculumChunks, syntheticQaPairs } from '../../db/schema.ts';
import { buildQaGeneratorPrompt } from '../../prompts/rag/qa-generator.ts';
import { logger } from '../../platform/logging/logger.ts';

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

const QA_PER_CHUNK = 3;
const GRADE_BLOOMS_MAP: Record<number, number[]> = {
  4: [1, 2],
  5: [1, 2, 3],
  6: [2, 3, 4],
  7: [2, 3, 4],
  8: [3, 4],
  9: [3, 4, 5, 6],
  10: [4, 5, 6],
};

function targetBloomsLevels(grade: number, count: number): number[] {
  const allowed = GRADE_BLOOMS_MAP[grade] ?? [2, 3, 4];
  if (count <= 1) return [allowed[Math.floor(allowed.length / 2)]!];

  const targets: number[] = [];
  for (let i = 0; i < count; i++) {
    const idx = Math.round((i * (allowed.length - 1)) / Math.max(count - 1, 1));
    const level = allowed[idx]!;
    if (!targets.includes(level)) {
      targets.push(level);
    }
  }

  let cursor = 0;
  while (targets.length < count) {
    const level = allowed[cursor % allowed.length]!;
    targets.push(level);
    cursor++;
  }

  return targets.slice(0, count);
}

function normalizeQaPairs(
  pairs: z.infer<typeof QaPairSchema>[],
  allowedLevels: number[],
  targetLevels: number[],
): z.infer<typeof QaPairSchema>[] {
  return pairs.map((pair, index) => {
    const cleanQuestion = pair.question.trim().replace(/\s+/g, ' ');
    const cleanAnswer = pair.idealAnswer.trim().replace(/\s+/g, ' ');
    const requestedLevel = targetLevels[index] ?? targetLevels[targetLevels.length - 1] ?? 2;
    const bloomsLevel = allowedLevels.includes(pair.bloomsLevel)
      ? pair.bloomsLevel
      : requestedLevel;

    return {
      question: cleanQuestion,
      idealAnswer: cleanAnswer,
      bloomsLevel,
    };
  });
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

export interface QaGenerationOptions {
  skipExisting?: boolean;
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

export async function generateQaPairsForDocument(
  documentId: string,
  opts: QaGenerationOptions = {},
): Promise<QaGenerationStats> {
  const { skipExisting = true, grade } = opts;

  const allChunks = await db
    .select()
    .from(curriculumChunks)
    .where(eq(curriculumChunks.documentId, documentId));

  const chunks =
    grade !== undefined ? allChunks.filter((chunk) => chunk.grade === grade) : allChunks;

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
    if (skipExisting && existingChunkIds.has(chunk.id)) {
      chunksSkippedExisting++;
      continue;
    }

    if ((chunk.tokenCount ?? 0) < 30) {
      chunksSkippedShort++;
      continue;
    }

    chunksEligible++;

    const allowedBloomsLevels = GRADE_BLOOMS_MAP[chunk.grade] ?? [2, 3, 4];
    const requiredBloomsLevels = targetBloomsLevels(chunk.grade, QA_PER_CHUNK);
    let result: z.infer<typeof QaBatchSchema>;
    try {
      const { text } = await generateText({
        model: textModel,
        prompt: buildQaGeneratorPrompt({
          grade: chunk.grade,
          chunkText: chunk.chunkText,
          topicId: chunk.topicId,
          qaCount: QA_PER_CHUNK,
          targetBloomsLevels: requiredBloomsLevels,
          allowedBloomsLevels,
        }),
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

      result = {
        pairs: normalizeQaPairs(result.pairs, allowedBloomsLevels, requiredBloomsLevels),
      };

      const uniqueLevels = new Set(result.pairs.map((pair) => pair.bloomsLevel));
      if (uniqueLevels.size < Math.min(QA_PER_CHUNK, allowedBloomsLevels.length)) {
        result = {
          pairs: result.pairs.map((pair, index) => ({
            ...pair,
            bloomsLevel: requiredBloomsLevels[index] ?? pair.bloomsLevel,
          })),
        };
      }
    } catch (err) {
      logger.error({ chunkId: chunk.id, err }, '[qaGenerator] chunk QA generation failed');
      chunksFailed++;
      continue;
    }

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
          logger.warn(
            { actualLength: embedding.length, expectedLength: 1024 },
            '[qaGenerator] unexpected embedding length, storing QA without question embedding',
          );
          return [];
        }
        return embedding;
      });
    } catch {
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
