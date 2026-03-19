/**
 * hints-generator.ts
 *
 * Generates progressive AI hints for QuickFire questions using the Socratic method
 *
 * Strategy:
 * - Hint 1: High-level concept reminder
 * - Hint 2: Point to specific rule/formula
 * - Hint 3: Strong nudge without revealing answer
 * - Solution (hint_number = 0): Full step-by-step solution
 */

import { generateObject } from 'ai';
import { textModel } from '../rag/models.ts';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import db from '../../db/client.ts';
import { curriculumChunks } from '../../db/schema.ts';
import {
  quickfireHints,
  quickfireQuestions,
  quickfireSessions,
} from '../../db/quickfire.schema.ts';
import type { QuestionOption } from './types.ts';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface HintData {
  id: string;
  hintNumber: number;
  hintText: string;
  isSolution: boolean;
}

export interface QuestionWithContext {
  id: string;
  questionText: string;
  options: QuestionOption[];
  correctAnswer: string;
  grade: number;
  subject: string;
  subStrand?: string | undefined;
  sourceChunkId?: string | undefined;
}

// ─── Schemas ─────────────────────────────────────────────────────────────────

const HintsSchema = z.object({
  hint1: z.string().describe('High-level concept reminder without revealing answer'),
  hint2: z.string().describe('Point to specific rule, formula, or key fact'),
  hint3: z.string().describe('Strong nudge towards the answer without explicitly revealing it'),
});

const SolutionSchema = z.object({
  whatsBeingAsked: z.string().describe('Restate the problem clearly'),
  keyConcepts: z.string().describe('List formulas, rules, or definitions needed'),
  stepByStepSolution: z
    .string()
    .describe(
      'Detailed solution with calculations and reasoning. Use $...$ for KaTeX math notation',
    ),
  finalAnswer: z.string().describe('State the answer with units and brief justification'),
});

// ─── Main Functions ──────────────────────────────────────────────────────────

/**
 * Generate or retrieve hints for a question
 */
export async function generateHints(questionId: string): Promise<HintData[]> {
  // Check if hints already exist (cached)
  const existingHints = await db
    .select()
    .from(quickfireHints)
    .where(eq(quickfireHints.questionId, questionId));

  if (existingHints.length > 0) {
    return existingHints.map((h) => ({
      id: h.id,
      hintNumber: h.hintNumber,
      hintText: h.hintText,
      isSolution: h.isSolution,
    }));
  }

  // Fetch question with context
  const question = await getQuestionWithContext(questionId);

  // Generate hints using AI
  const hints = await generateProgressiveHints(question);

  // Save to database
  const savedHints = await db
    .insert(quickfireHints)
    .values(
      hints.map((hint) => ({
        questionId,
        hintNumber: hint.hintNumber,
        hintText: hint.hintText,
        isSolution: hint.isSolution,
      })),
    )
    .returning();

  return savedHints.map((h) => ({
    id: h.id,
    hintNumber: h.hintNumber,
    hintText: h.hintText,
    isSolution: h.isSolution,
  }));
}

/**
 * Generate full solution for a question
 */
export async function generateSolution(questionId: string): Promise<HintData> {
  // Check if solution already exists
  const [existingSolution] = await db
    .select()
    .from(quickfireHints)
    .where(eq(quickfireHints.questionId, questionId))
    .limit(1);

  if (existingSolution && existingSolution.hintNumber === 0) {
    return {
      id: existingSolution.id,
      hintNumber: existingSolution.hintNumber,
      hintText: existingSolution.hintText,
      isSolution: existingSolution.isSolution,
    };
  }

  // Fetch question with context
  const question = await getQuestionWithContext(questionId);

  // Generate solution using AI
  const solution = await generateFullSolution(question);

  // Save to database (hint_number = 0 for solutions)
  const savedSolutions = await db
    .insert(quickfireHints)
    .values({
      questionId,
      hintNumber: 0,
      hintText: solution,
      isSolution: true,
    })
    .returning();

  const savedSolution = savedSolutions[0];
  if (!savedSolution) {
    throw new Error('Failed to save solution');
  }

  return {
    id: savedSolution.id,
    hintNumber: savedSolution.hintNumber,
    hintText: savedSolution.hintText,
    isSolution: savedSolution.isSolution,
  };
}

// ─── Helper Functions ────────────────────────────────────────────────────────

/**
 * Get question with curriculum context
 */
async function getQuestionWithContext(questionId: string): Promise<QuestionWithContext> {
  const [result] = await db
    .select({
      question: quickfireQuestions,
      session: quickfireSessions,
    })
    .from(quickfireQuestions)
    .innerJoin(quickfireSessions, eq(quickfireQuestions.sessionId, quickfireSessions.id))
    .where(eq(quickfireQuestions.id, questionId))
    .limit(1);

  if (!result) {
    throw new Error(`Question ${questionId} not found`);
  }

  const question = result.question;
  const session = result.session;

  return {
    id: question.id,
    questionText: question.questionText,
    options: question.options as QuestionOption[],
    correctAnswer: question.correctAnswer,
    grade: session.grade,
    subject: session.subject,
    subStrand: question.subStrand ?? undefined,
    sourceChunkId: question.sourceChunkId ?? undefined,
  };
}

/**
 * Fetch curriculum context for question
 */
async function getCurriculumContext(sourceChunkId?: string): Promise<string> {
  if (!sourceChunkId) {
    return 'No specific curriculum context available.';
  }

  const [chunk] = await db
    .select()
    .from(curriculumChunks)
    .where(eq(curriculumChunks.id, sourceChunkId))
    .limit(1);

  return chunk?.chunkText ?? 'No curriculum context available.';
}

/**
 * Generate 3 progressive hints using AI
 */
async function generateProgressiveHints(
  question: QuestionWithContext,
): Promise<Array<{ hintNumber: number; hintText: string; isSolution: boolean }>> {
  const curriculumContext = await getCurriculumContext(question.sourceChunkId);

  const optionsText = question.options.map((opt) => `${opt.id}. ${opt.text}`).join('\n');

  const prompt = `You are a CBC Grade ${question.grade} ${question.subject} tutor using the Socratic method.

Generate 3 progressive hints for this multiple-choice question. DO NOT reveal the correct answer explicitly.

**Question:** ${question.questionText}

**Options:**
${optionsText}

**Curriculum Context:**
${curriculumContext}

**Requirements:**
- **Hint 1:** High-level concept reminder (e.g., "Think about the formula for combined rates")
  - Should point student to the relevant concept or topic
  - Very general, no specific calculations

- **Hint 2:** Point to specific rule/formula (e.g., "Pipe A's rate is 1/4 per hour")
  - More specific than Hint 1
  - Mention key formulas, definitions, or facts needed

- **Hint 3:** Strong nudge without revealing answer (e.g., "Calculate the net rate when both work together")
  - Very close to solution but don't say "the answer is X"
  - Guide through the key step needed to find the answer

**Important:**
- Use Grade ${question.grade} vocabulary
- Encourage reasoning, not memorization
- Be supportive and educational
- DO NOT reveal which option (A/B/C/D) is correct

Return a valid JSON object matching this structure:
{
  "hint1": "string",
  "hint2": "string",
  "hint3": "string"
}`;

  try {
    const result = await generateObject({
      model: textModel,
      schema: HintsSchema,
      prompt,
    });

    return [
      { hintNumber: 1, hintText: result.object.hint1, isSolution: false },
      { hintNumber: 2, hintText: result.object.hint2, isSolution: false },
      { hintNumber: 3, hintText: result.object.hint3, isSolution: false },
    ];
  } catch (error) {
    console.error('[QuickFire] Failed to generate hints:', error);
    throw new Error('Failed to generate hints. Please try again.');
  }
}

/**
 * Generate complete step-by-step solution
 */
async function generateFullSolution(question: QuestionWithContext): Promise<string> {
  const curriculumContext = await getCurriculumContext(question.sourceChunkId);

  const optionsText = question.options.map((opt) => `${opt.id}. ${opt.text}`).join('\n');

  const correctOption = question.options.find((opt) => opt.id === question.correctAnswer);

  const prompt = `Provide a complete, step-by-step solution for this CBC Grade ${question.grade} ${question.subject} question.

**Question:** ${question.questionText}

**Options:**
${optionsText}

**Correct Answer:** ${question.correctAnswer}. ${correctOption?.text}

**Curriculum Context:**
${curriculumContext}

**Format Requirements:**
Provide a detailed solution with these sections:

1. **What's Being Asked:** Restate the problem clearly in 1-2 sentences

2. **Key Concepts:** List formulas, rules, or definitions needed (bullet points)

3. **Step-by-Step Solution:**
   - Show all calculations with units
   - Explain each step's reasoning
   - Use KaTeX math notation for formulas (wrap in $...$)
   - Example: "Area = length × width = $8 \\text{ cm} \\times 5 \\text{ cm} = 40 \\text{ cm}^2$"

4. **Final Answer:** State the answer clearly with units and brief justification

**Important:**
- Use Grade ${question.grade} vocabulary
- Be thorough but clear
- Show working for all calculations
- Explain WHY each step is taken, not just WHAT you're doing

Return a valid JSON object matching this structure:
{
  "whatsBeingAsked": "string",
  "keyConcepts": "string",
  "stepByStepSolution": "string",
  "finalAnswer": "string"
}`;

  try {
    const result = await generateObject({
      model: textModel,
      schema: SolutionSchema,
      prompt,
    });

    // Format as markdown
    const solution = `## What's Being Asked

${result.object.whatsBeingAsked}

## Key Concepts

${result.object.keyConcepts}

## Step-by-Step Solution

${result.object.stepByStepSolution}

## Final Answer

${result.object.finalAnswer}`;

    return solution;
  } catch (error) {
    console.error('[QuickFire] Failed to generate solution:', error);
    throw new Error('Failed to generate solution. Please try again.');
  }
}
