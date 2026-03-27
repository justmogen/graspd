/**
 * Generates CBC-aligned multiple-choice questions for QuickFire sessions
 *
 * Strategy:
 * 1. Query synthetic_qa_pairs for existing questions
 * 2. Convert text questions to MCQ format using AI
 * 3. Fallback: Generate new MCQs from curriculum chunks using RAG
 */

import { generateObject } from 'ai';
import crypto from 'crypto';
import { textModel } from '../rag/models.ts';
import { z } from 'zod';
import { eq, and, gte, lte, desc, type SQL } from 'drizzle-orm';
import db from '../../db/client.ts';
import { syntheticQaPairs, curriculumChunks, curriculumSubjects } from '../../db/schema.ts';
import type { GeneratedQuestion } from './types.ts';

const DIFFICULTY_BLOOM_MAP: Record<string, { min: number; max: number }> = {
  easy: { min: 1, max: 2 }, // Remember, Understand
  medium: { min: 3, max: 4 }, // Apply, Analyze
  hard: { min: 5, max: 6 }, // Evaluate, Create
};

// ─── Schemas ─────────────────────────────────────────────────────────────────

const MCQOptionSchema = z.object({
  id: z.enum(['A', 'B', 'C', 'D']).describe('Option letter'),
  text: z.string().describe('Option text'),
});

const MCQQuestionSchema = z.object({
  questionText: z.string().describe('The question text'),
  options: z.array(MCQOptionSchema).length(4).describe('Exactly 4 options'),
  correctAnswer: z.enum(['A', 'B', 'C', 'D']).describe('The correct answer letter'),
  marks: z.number().int().min(3).max(7).describe('Marks for this question'),
  bloomLevel: z.number().int().min(1).max(6).describe('Blooms taxonomy level 1-6'),
  subStrand: z.string().optional().describe('Sub-strand/topic name'),
});

const MCQBatchSchema = z.object({
  questions: z.array(MCQQuestionSchema).min(1).describe('Array of MCQ questions'),
});

// ─── Main Generation Function ────────────────────────────────────────────────

/**
 * Generate questions for a QuickFire session
 */
export async function generateQuestions(
  grade: number,
  subject: string,
  difficulty: 'easy' | 'medium' | 'hard',
  count: number,
  seed = 'default',
): Promise<GeneratedQuestion[]> {
  const bloomRange = DIFFICULTY_BLOOM_MAP[difficulty];

  if (!bloomRange) {
    throw new Error(`Invalid difficulty level: ${difficulty}`);
  }

  // Try to get questions from synthetic_qa_pairs first
  const existing = await getQuestionsFromSyntheticPairs(grade, subject, bloomRange, count, seed);

  if (existing.length >= count) {
    // Convert to MCQ format using AI
    return await convertTextToMCQ(existing, grade, subject);
  }

  // Fallback: Generate new questions from curriculum chunks
  return await generateQuestionsFromCurriculum(grade, subject, difficulty, count, seed);
}

function deterministicRank(id: string, seed: string): string {
  return crypto.createHash('sha256').update(`${seed}:${id}`).digest('hex');
}

function deterministicSample<T extends { id: string }>(
  rows: T[],
  count: number,
  seed: string,
): T[] {
  if (rows.length <= count) return rows;

  return [...rows]
    .sort((a, b) => deterministicRank(a.id, seed).localeCompare(deterministicRank(b.id, seed)))
    .slice(0, count);
}

// ─── Strategy 1: Synthetic QA Pairs ──────────────────────────────────────────

/**
 * Query existing synthetic_qa_pairs
 */
async function getQuestionsFromSyntheticPairs(
  grade: number,
  subject: string,
  bloomRange: { min: number; max: number },
  count: number,
  seed: string,
): Promise<
  Array<{
    id: string;
    question: string;
    idealAnswer: string;
    bloomsLevel: number;
    subStrand: string | null;
    chunkId: string;
  }>
> {
  const [subjectRow] = await db
    .select({ id: curriculumSubjects.id })
    .from(curriculumSubjects)
    .where(eq(curriculumSubjects.slug, subject))
    .limit(1);

  const conditions: SQL[] = [
    eq(syntheticQaPairs.grade, grade),
    eq(syntheticQaPairs.contentType, 'notes'),
    gte(syntheticQaPairs.bloomsLevel, bloomRange.min),
    lte(syntheticQaPairs.bloomsLevel, bloomRange.max),
  ];
  if (subjectRow) conditions.push(eq(syntheticQaPairs.subjectId, subjectRow.id));

  const candidateLimit = Math.max(count * 12, 120);

  const candidateRows = await db
    .select({
      id: syntheticQaPairs.id,
      question: syntheticQaPairs.question,
      idealAnswer: syntheticQaPairs.idealAnswer,
      bloomsLevel: syntheticQaPairs.bloomsLevel,
      chunkId: syntheticQaPairs.chunkId,
    })
    .from(syntheticQaPairs)
    .where(and(...conditions))
    .orderBy(desc(syntheticQaPairs.createdAt), desc(syntheticQaPairs.id))
    .limit(candidateLimit);

  const results = deterministicSample(candidateRows, count, `${seed}:qa-pairs`);

  return results.map((r) => ({
    id: r.id,
    question: r.question,
    idealAnswer: r.idealAnswer,
    bloomsLevel: r.bloomsLevel,
    subStrand: null,
    chunkId: r.chunkId,
  }));
}

/**
 * Convert text Q&A pairs to MCQ format using AI
 */
async function convertTextToMCQ(
  qaPairs: Array<{
    id: string;
    question: string;
    idealAnswer: string;
    bloomsLevel: number;
    subStrand: string | null;
    chunkId: string;
  }>,
  grade: number,
  subject: string,
): Promise<GeneratedQuestion[]> {
  const mcqQuestions: GeneratedQuestion[] = [];

  // Process in batches to avoid rate limits
  for (const qa of qaPairs) {
    try {
      const prompt = `You are a CBC-aligned assessment creator for Grade ${grade} ${subject}.

Convert this open-ended question into a multiple-choice question (MCQ) with 4 options:

**Question:** ${qa.question}
**Ideal Answer:** ${qa.idealAnswer}

**Requirements:**
- Create 4 options (A, B, C, D)
- One option MUST be the correct answer (based on the ideal answer)
- Three options MUST be plausible distractors (common misconceptions or errors)
- Use age-appropriate language for Grade ${grade}
- Keep options concise (1-2 sentences max)
- Use Kenyan context where relevant

Return a valid JSON object matching this structure:
{
  "questionText": "string",
  "options": [
    { "id": "A", "text": "string" },
    { "id": "B", "text": "string" },
    { "id": "C", "text": "string" },
    { "id": "D", "text": "string" }
  ],
  "correctAnswer": "A" | "B" | "C" | "D",
  "marks": 3-7,
  "bloomLevel": ${qa.bloomsLevel}
}`;

      const result = await generateObject({
        model: textModel,
        schema: MCQQuestionSchema,
        prompt,
      });

      mcqQuestions.push({
        questionText: result.object.questionText,
        options: result.object.options,
        correctAnswer: result.object.correctAnswer,
        marks: result.object.marks,
        bloomLevel: result.object.bloomLevel,
        subStrand: qa.subStrand ?? undefined,
        sourceChunkId: qa.chunkId,
      });
    } catch (error) {
      console.error(`[QuickFire] Failed to convert QA pair ${qa.id} to MCQ:`, error);
      // Continue with next question
    }
  }

  return mcqQuestions;
}

// ─── Strategy 2: Generate from Curriculum ────────────────────────────────────

/**
 * Generate fresh MCQs from curriculum chunks using RAG
 */
async function generateQuestionsFromCurriculum(
  grade: number,
  subject: string,
  difficulty: 'easy' | 'medium' | 'hard',
  count: number,
  seed: string,
): Promise<GeneratedQuestion[]> {
  const bloomRange = DIFFICULTY_BLOOM_MAP[difficulty];

  if (!bloomRange) {
    throw new Error(`Invalid difficulty level: ${difficulty}`);
  }

  const [subjectRow] = await db
    .select({ id: curriculumSubjects.id })
    .from(curriculumSubjects)
    .where(eq(curriculumSubjects.slug, subject))
    .limit(1);

  const chunkConditions: SQL[] = [
    eq(curriculumChunks.grade, grade),
    eq(curriculumChunks.contentType, 'notes'),
  ];
  if (subjectRow) chunkConditions.push(eq(curriculumChunks.subjectId, subjectRow.id));

  // Fetch candidate curriculum chunks then deterministically sample per session seed.
  const candidateChunks = await db
    .select({
      id: curriculumChunks.id,
      chunkText: curriculumChunks.chunkText,
    })
    .from(curriculumChunks)
    .where(and(...chunkConditions))
    .orderBy(desc(curriculumChunks.createdAt), desc(curriculumChunks.id))
    .limit(240);

  const chunks = deterministicSample(candidateChunks, 20, `${seed}:chunks`);

  if (chunks.length === 0) {
    throw new Error(
      `No curriculum content found for Grade ${grade} ${subject}. Please upload curriculum documents first.`,
    );
  }

  // Combine chunks for context
  const curriculumContext = chunks
    .map((c, i) => `[Chunk ${i + 1}]\n${c.chunkText}`)
    .join('\n\n---\n\n');

  const prompt = `You are a CBC-aligned assessment creator for Grade ${grade} ${subject}.

Generate ${count} multiple-choice questions (MCQ) with these requirements:

**Difficulty:** ${difficulty} (Bloom's Taxonomy levels ${bloomRange.min}-${bloomRange.max})
- Level 1-2 (Easy): Remember, Understand - direct recall and comprehension
- Level 3-4 (Medium): Apply, Analyze - problem-solving and breaking down concepts
- Level 5-6 (Hard): Evaluate, Create - critical thinking and synthesis

**Question Format:**
- Each question has exactly 4 options (A, B, C, D)
- Only ONE option is correct
- Three options are plausible distractors (common mistakes or misconceptions)
- Marks: 3-7 per question based on complexity
- Use age-appropriate language for Grade ${grade}
- Use Kenyan context (e.g., Kenyan names, places, currency - KES)

**Content Requirements:**
- Cover diverse sub-strands from the curriculum context below
- Questions must be grounded in the curriculum content provided
- Ensure variety in question types (calculations, concepts, applications, reasoning)

**Curriculum Context:**
${curriculumContext}

Return a valid JSON object with an array of questions.`;

  try {
    const result = await generateObject({
      model: textModel,
      schema: MCQBatchSchema,
      prompt,
      temperature: 0.8, // Higher temperature for more variety
    });

    return result.object.questions.map((q) => ({
      questionText: q.questionText,
      options: q.options,
      correctAnswer: q.correctAnswer,
      marks: q.marks,
      bloomLevel: q.bloomLevel,
      subStrand: q.subStrand,
      sourceChunkId: chunks[0]?.id,
    }));
  } catch (error) {
    console.error('[QuickFire] Failed to generate questions from curriculum:', error);
    throw new Error('Failed to generate QuickFire questions. Please try again.');
  }
}
