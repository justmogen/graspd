/**
 * explanation-generator.ts
 *
 * Generates AI-powered explanations for QuickFire answer evaluations
 *
 * Provides:
 * - Clear, encouraging feedback for correct answers
 * - Educational explanations for incorrect answers
 * - CBC-aligned reasoning appropriate for grade level
 */

import { generateText } from 'ai';
import { textModel } from '../rag/models.ts';
import { eq } from 'drizzle-orm';
import db from '../../db/client.ts';
import { curriculumChunks } from '../../db/schema.ts';
import type { QuestionOption } from './types.ts';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface ExplanationInput {
  questionText: string;
  options: QuestionOption[];
  correctAnswer: string;
  studentAnswer: string;
  isCorrect: boolean;
  grade: number;
  subject: string;
  subStrand?: string | undefined;
  sourceChunkId?: string | undefined;
}

// ─── Main Function ───────────────────────────────────────────────────────────

/**
 * Generate AI explanation for answer evaluation
 */
export async function generateExplanation(input: ExplanationInput): Promise<string> {
  const curriculumContext = await getCurriculumContext(input.sourceChunkId);

  const optionsText = input.options.map((opt) => `${opt.id}. ${opt.text}`).join('\n');

  const correctOption = input.options.find((opt) => opt.id === input.correctAnswer);
  const studentOption = input.options.find((opt) => opt.id === input.studentAnswer);

  // Different prompts for correct vs incorrect answers
  const prompt = input.isCorrect
    ? generateCorrectAnswerPrompt(input, optionsText, correctOption, curriculumContext)
    : generateIncorrectAnswerPrompt(
        input,
        optionsText,
        correctOption,
        studentOption,
        curriculumContext,
      );

  try {
    const result = await generateText({
      model: textModel,
      prompt,
    });

    return result.text.trim();
  } catch (error) {
    console.error('[QuickFire] Failed to generate explanation:', error);
    // Fallback to basic explanation
    return getFallbackExplanation(input, correctOption);
  }
}

// ─── Prompt Builders ─────────────────────────────────────────────────────────

/**
 * Prompt for correct answer explanation
 */
function generateCorrectAnswerPrompt(
  input: ExplanationInput,
  optionsText: string,
  correctOption: QuestionOption | undefined,
  curriculumContext: string,
): string {
  return `You are a supportive CBC Grade ${input.grade} ${input.subject} tutor providing feedback on a QuickFire quiz.

The student answered CORRECTLY. Provide encouraging feedback that explains WHY the answer is correct.

**Question:** ${input.questionText}

**Options:**
${optionsText}

**Correct Answer:** ${input.correctAnswer}. ${correctOption?.text}

**Curriculum Context:**
${curriculumContext}

**Requirements:**
- Start with positive reinforcement (e.g., "Excellent!", "Well done!", "Correct!")
- Explain the reasoning behind the correct answer in 2-3 sentences
- Reference key concepts, formulas, or principles
- Use Grade ${input.grade} vocabulary
- Be encouraging and educational
- Keep it concise (max 3 sentences)

**Example Format:**
"Excellent! [Answer] is correct because [brief explanation of reasoning]. [Additional insight or connection to concept]."

Provide ONLY the explanation text, no additional formatting or labels:`;
}

/**
 * Prompt for incorrect answer explanation
 */
function generateIncorrectAnswerPrompt(
  input: ExplanationInput,
  optionsText: string,
  correctOption: QuestionOption | undefined,
  studentOption: QuestionOption | undefined,
  curriculumContext: string,
): string {
  return `You are a supportive CBC Grade ${input.grade} ${input.subject} tutor providing feedback on a QuickFire quiz.

The student answered INCORRECTLY. Provide constructive feedback that:
1. Gently explains why their answer is wrong
2. Explains why the correct answer is right
3. Encourages learning from the mistake

**Question:** ${input.questionText}

**Options:**
${optionsText}

**Student's Answer:** ${input.studentAnswer}. ${studentOption?.text}
**Correct Answer:** ${input.correctAnswer}. ${correctOption?.text}

**Curriculum Context:**
${curriculumContext}

**Requirements:**
- Be supportive and encouraging (avoid "wrong", "incorrect" - use "not quite", "close", etc.)
- Explain the common misconception that led to the student's choice
- Explain why the correct answer is right with clear reasoning
- Reference key concepts, formulas, or principles
- Use Grade ${input.grade} vocabulary
- Keep it concise (max 4 sentences)
- End with encouragement

**Example Format:**
"That's a common mistake! [Brief explanation of why student's answer is wrong]. The correct answer is [X] because [clear explanation]. [Encouragement or tip]."

Provide ONLY the explanation text, no additional formatting or labels:`;
}

// ─── Helper Functions ────────────────────────────────────────────────────────

/**
 * Fetch curriculum context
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
 * Fallback explanation if AI generation fails
 */
function getFallbackExplanation(
  input: ExplanationInput,
  correctOption: QuestionOption | undefined,
): string {
  if (input.isCorrect) {
    return `Excellent! ${correctOption?.text} is the correct answer. You've demonstrated a good understanding of this concept.`;
  }

  return `The correct answer is ${input.correctAnswer}: ${correctOption?.text}. Review the question carefully and consider the key concepts involved. You'll do better next time!`;
}
