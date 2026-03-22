/**
 * QuickFire Service - Business logic for AI-powered rapid assessment sessions
 *
 * This service handles the core functionality of QuickFire mode:
 * - Session creation with AI-generated questions
 * - Answer submission and real-time evaluation
 * - Progress tracking and completion management
 * - Results generation with detailed analytics
 */

import { AppError } from '../../lib/AppError.ts';
import type {
  CreateQuickFireSessionInput,
  SubmitAnswerInput,
  ToggleFlagInput,
  CompleteSessionInput,
} from './quickfire.schema.ts';
import type { QuickFireSessionWithQuestions, AnswerEvaluation, SessionResults } from './types.ts';

// AI Generation Services
import { generateQuestions } from './question-generator.ts';
import { generateHints, generateSolution } from './hints-generator.ts';

// Helper Functions
import {
  getStudentProfile,
  createSessionRecord,
  createQuestionRecords,
  validateQuestionOwnership,
  validateSessionOwnership,
  formatSession,
  formatQuestions,
  calculateSessionStats,
} from './quickfire.helpers.ts';

// Session Operations
import {
  buildSessionResults,
  updateQuestionFlag,
  processAnswerSubmission,
  completeSessionRecord,
  getSessionQuestions,
} from './session.operations.ts';

/**
 * Create a new QuickFire session with AI-generated questions
 */
export async function createQuickFireSession(
  userId: string,
  data: CreateQuickFireSessionInput,
): Promise<QuickFireSessionWithQuestions> {
  const { grade, subject } = await getStudentProfile(userId);

  const session = await createSessionRecord(
    userId,
    grade,
    subject,
    data.difficulty,
    data.timerMinutes,
    data.questionCount,
  );

  try {
    const generatedQuestions = await generateQuestions(
      grade,
      subject,
      data.difficulty,
      data.questionCount,
      session.id,
    );
    const questionRecords = await createQuestionRecords(session.id, generatedQuestions);

    return {
      session: formatSession(session),
      questions: formatQuestions(questionRecords),
    };
  } catch (error) {
    // Clean up session if question generation fails
    const { eq } = await import('drizzle-orm');
    const db = (await import('../../db/client.ts')).default;
    const { quickfireSessions } = await import('../../db/quickfire.schema.ts');

    await db.delete(quickfireSessions).where(eq(quickfireSessions.id, session.id));
    console.error('[QuickFire] Question generation failed:', error);
    throw new AppError(500, 'INTERNAL_ERROR', 'Failed to generate questions for QuickFire session');
  }
}

/**
 * Get session details with all questions for the student interface
 */
export async function getQuickFireSession(
  sessionId: string,
  userId: string,
): Promise<QuickFireSessionWithQuestions> {
  const session = await validateSessionOwnership(sessionId, userId);
  const questions = await getSessionQuestions(sessionId);

  return {
    session: formatSession(session),
    questions: formatQuestions(questions),
  };
}

/**
 * Submit answer and get immediate AI-powered evaluation
 */
export async function submitAnswer(
  questionId: string,
  userId: string,
  data: SubmitAnswerInput,
): Promise<AnswerEvaluation> {
  const { question, session } = await validateQuestionOwnership(questionId, userId);

  if (question.studentAnswer !== null) {
    throw AppError.conflict('Question already answered');
  }

  return await processAnswerSubmission(
    question,
    session,
    data.studentAnswer,
    data.timeSpentSeconds,
  );
}

/**
 * Toggle question flag status (for review marking)
 */
export async function toggleQuestionFlag(
  questionId: string,
  userId: string,
  data: ToggleFlagInput,
): Promise<void> {
  await updateQuestionFlag(questionId, userId, data.isFlagged);
}

/**
 * Complete session and calculate final results
 */
export async function completeQuickFireSession(
  sessionId: string,
  userId: string,
  data: CompleteSessionInput,
) {
  const session = await validateSessionOwnership(sessionId, userId);

  if (session.status !== 'in_progress') {
    throw AppError.conflict('Session already completed');
  }

  const questions = await getSessionQuestions(sessionId);
  const summary = calculateSessionStats(questions);
  const updatedSession = await completeSessionRecord(sessionId, data.timeSpentSeconds, summary);

  return { session: updatedSession, summary };
}

/**
 * Get completed session results for review
 */
export async function getSessionResults(
  sessionId: string,
  userId: string,
): Promise<SessionResults> {
  return await buildSessionResults(sessionId, userId);
}

/**
 * Generate progressive hints for a question
 */
export async function generateQuestionHints(questionId: string, userId: string) {
  await validateQuestionOwnership(questionId, userId);
  const hints = await generateHints(questionId);

  return hints
    .filter((hint) => !hint.isSolution)
    .map((hint) => ({
      id: hint.id,
      hintNumber: hint.hintNumber,
      hintText: hint.hintText,
    }));
}

/**
 * Get complete solution for a question
 */
export async function getQuestionSolution(questionId: string, userId: string) {
  await validateQuestionOwnership(questionId, userId);
  const solution = await generateSolution(questionId);
  return { solutionText: solution.hintText };
}
