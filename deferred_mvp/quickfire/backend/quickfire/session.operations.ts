/**
 * Session management operations for QuickFire
 * Handles session lifecycle, answer processing, and result compilation
 */

import { eq } from 'drizzle-orm';
import db from '../../db/client.ts';
import { quickfireSessions, quickfireQuestions } from '../../db/quickfire.schema.ts';
import { AppError } from '../../lib/AppError.ts';
import type { SessionResults, AnswerEvaluation, QuestionOption, SessionSummary } from './types.ts';
import { generateExplanation } from './explanation-generator.ts';
import {
  validateSessionOwnership,
  calculateSessionStats,
  formatDetailedQuestions,
} from './quickfire.helpers.ts';

/**
 * Process answer submission and generate AI explanation
 */
export async function processAnswerSubmission(
  question: typeof quickfireQuestions.$inferSelect,
  session: typeof quickfireSessions.$inferSelect,
  studentAnswer: string,
  timeSpentSeconds?: number,
): Promise<AnswerEvaluation> {
  const isCorrect = studentAnswer === question.correctAnswer;
  const earnedMarks = isCorrect ? question.marks : 0;

  // Generate AI explanation
  const explanation = await generateExplanation({
    questionText: question.questionText,
    options: question.options as QuestionOption[],
    correctAnswer: question.correctAnswer,
    studentAnswer,
    isCorrect,
    grade: session.grade,
    subject: session.subject,
    subStrand: question.subStrand ?? undefined,
    sourceChunkId: question.sourceChunkId ?? undefined,
  });

  // Update question record
  await db
    .update(quickfireQuestions)
    .set({
      studentAnswer,
      isCorrect,
      aiExplanation: explanation,
      answeredAt: new Date(),
      evaluatedAt: new Date(),
      timeSpentSeconds,
      updatedAt: new Date(),
    })
    .where(eq(quickfireQuestions.id, question.id));

  return {
    isCorrect,
    correctAnswer: question.correctAnswer,
    explanation,
    marks: question.marks,
    earnedMarks,
  };
}

/**
 * Update session completion status
 */
export async function completeSessionRecord(
  sessionId: string,
  timeSpentSeconds: number,
  summary: SessionSummary,
) {
  const [updatedSession] = await db
    .update(quickfireSessions)
    .set({
      status: 'completed',
      completedAt: new Date(),
      timeSpentSeconds,
      scorePercentage: summary.scorePercentage.toFixed(2),
      totalMarks: summary.totalMarks,
      earnedMarks: summary.earnedMarks.toString(),
      updatedAt: new Date(),
    })
    .where(eq(quickfireSessions.id, sessionId))
    .returning();

  if (!updatedSession) throw new Error('Failed to update session');
  return updatedSession;
}

/**
 * Get questions for a session
 */
export async function getSessionQuestions(sessionId: string) {
  return await db
    .select()
    .from(quickfireQuestions)
    .where(eq(quickfireQuestions.sessionId, sessionId))
    .orderBy(quickfireQuestions.questionNumber);
}

/**
 * Get session results for review
 */
export async function buildSessionResults(
  sessionId: string,
  userId: string,
): Promise<SessionResults> {
  // Validate session ownership
  const session = await validateSessionOwnership(sessionId, userId);

  if (session.status === 'in_progress') {
    throw AppError.badRequest('Session must be completed before viewing results');
  }

  // Get all questions with answers
  const questions = await getSessionQuestions(sessionId);

  // Calculate and format session statistics
  const calculatedStats = calculateSessionStats(questions);

  return {
    session: {
      id: session.id,
      subject: session.subject,
      grade: session.grade,
      difficulty: session.difficulty,
      status: session.status,
      completedAt: session.completedAt?.toISOString() ?? '',
      timeSpentSeconds: session.timeSpentSeconds ?? 0,
    },
    summary: {
      ...calculatedStats,
      scorePercentage: parseFloat(session.scorePercentage ?? '0'),
      totalMarks: session.totalMarks ?? 0,
      earnedMarks: parseFloat(session.earnedMarks ?? '0'),
    },
    questions: formatDetailedQuestions(questions),
  };
}

/**
 * Toggle question flag status with validation
 */
export async function updateQuestionFlag(
  questionId: string,
  userId: string,
  isFlagged: boolean,
): Promise<void> {
  // Import here to avoid circular dependency
  const { validateQuestionOwnership } = await import('./quickfire.helpers.ts');

  await validateQuestionOwnership(questionId, userId);

  await db
    .update(quickfireQuestions)
    .set({
      isFlagged,
      updatedAt: new Date(),
    })
    .where(eq(quickfireQuestions.id, questionId));
}
