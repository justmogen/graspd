/**
 * Core helper functions for QuickFire service
 * Contains validation, database operations, and formatting utilities
 */

import { eq, and } from 'drizzle-orm';
import db from '../../db/client.ts';
import { quickfireSessions, quickfireQuestions } from '../../db/quickfire.schema.ts';
import { studentProfiles } from '../../db/student-profile.schema.ts';
import { AppError } from '../../lib/AppError.ts';
import type { QuestionOption, SessionSummary } from './types.ts';

/**
 * Get student profile with grade and subject
 */
export async function getStudentProfile(userId: string) {
  const [profile] = await db
    .select({ grade: studentProfiles.grade })
    .from(studentProfiles)
    .where(eq(studentProfiles.userId, userId))
    .limit(1);

  if (!profile?.grade) {
    throw AppError.badRequest('Complete your profile (grade required) before starting QuickFire.');
  }

  return { grade: profile.grade, subject: 'mathematics' as const };
}

/**
 * Create session database record
 */
export async function createSessionRecord(
  userId: string,
  grade: number,
  subject: string,
  difficulty: 'easy' | 'medium' | 'hard',
  timerMinutes: number,
  questionCount: number,
) {
  const [session] = await db
    .insert(quickfireSessions)
    .values({
      userId,
      subject: subject as 'mathematics',
      grade,
      difficulty,
      timerMinutes,
      questionCount,
      status: 'in_progress',
    })
    .returning();

  if (!session) throw new Error('Failed to create QuickFire session');
  return session;
}

/**
 * Create question records from generated questions
 */
// Inline type to ensure linter recognizes the type
type InlineGeneratedQuestion = {
  questionText: string;
  options: QuestionOption[];
  correctAnswer: string;
  marks: number;
  bloomLevel?: number | undefined;
  subStrand?: string | undefined;
  sourceChunkId?: string | undefined;
};

export async function createQuestionRecords(
  sessionId: string,
  generatedQuestions: InlineGeneratedQuestion[],
) {
  const values = generatedQuestions.map((q, i) => ({
    sessionId,
    questionNumber: i + 1,
    questionText: q.questionText,
    questionType: 'multiple_choice' as const,
    options: q.options,
    correctAnswer: q.correctAnswer,
    marks: q.marks,
    bloomLevel: q.bloomLevel ?? null,
    subStrand: q.subStrand ?? null,
    sourceChunkId: q.sourceChunkId ?? null,
  }));

  return await db.insert(quickfireQuestions).values(values).returning();
}

/**
 * Validate question ownership and return question with session
 */
export async function validateQuestionOwnership(questionId: string, userId: string) {
  const [result] = await db
    .select({ question: quickfireQuestions, session: quickfireSessions })
    .from(quickfireQuestions)
    .innerJoin(quickfireSessions, eq(quickfireQuestions.sessionId, quickfireSessions.id))
    .where(eq(quickfireQuestions.id, questionId))
    .limit(1);

  if (!result) throw AppError.notFound('Question not found');
  if (result.session.userId !== userId) {
    throw AppError.forbidden('You do not have access to this question');
  }

  return result;
}

/**
 * Validate session ownership and return session
 */
export async function validateSessionOwnership(sessionId: string, userId: string) {
  const [session] = await db
    .select()
    .from(quickfireSessions)
    .where(and(eq(quickfireSessions.id, sessionId), eq(quickfireSessions.userId, userId)))
    .limit(1);

  if (!session) throw AppError.notFound('QuickFire session not found');
  return session;
}

/**
 * Format session with calculated expiry time
 */
export function formatSession(session: typeof quickfireSessions.$inferSelect) {
  const expiresAt = new Date(session.startedAt);
  expiresAt.setMinutes(expiresAt.getMinutes() + session.timerMinutes);

  return {
    id: session.id,
    subject: session.subject,
    grade: session.grade,
    difficulty: session.difficulty,
    timerMinutes: session.timerMinutes,
    questionCount: session.questionCount,
    status: session.status,
    startedAt: session.startedAt.toISOString(),
    expiresAt: expiresAt.toISOString(),
  };
}

/**
 * Format questions for API response
 */
export function formatQuestions(questions: Array<typeof quickfireQuestions.$inferSelect>) {
  return questions.map((q) => ({
    id: q.id,
    questionNumber: q.questionNumber,
    questionText: q.questionText,
    questionType: q.questionType,
    options: q.options as QuestionOption[],
    marks: q.marks,
    bloomLevel: q.bloomLevel ?? undefined, // number or undefined
    subStrand: q.subStrand ?? undefined,
  }));
}

/**
 * Calculate session statistics from questions
 */
export function calculateSessionStats(
  questions: Array<typeof quickfireQuestions.$inferSelect>,
): SessionSummary {
  const totalQuestions = questions.length;
  const answered = questions.filter((q) => q.studentAnswer !== null).length;
  const correct = questions.filter((q) => q.isCorrect === true).length;
  const incorrect = questions.filter((q) => q.isCorrect === false).length;
  const totalMarks = questions.reduce((sum, q) => sum + q.marks, 0);
  const earnedMarks = questions.reduce((sum, q) => sum + (q.isCorrect ? q.marks : 0), 0);
  const scorePercentage = totalMarks > 0 ? (earnedMarks / totalMarks) * 100 : 0;

  return {
    totalQuestions,
    answered,
    skipped: totalQuestions - answered,
    correct,
    incorrect,
    scorePercentage: parseFloat(scorePercentage.toFixed(2)),
    totalMarks,
    earnedMarks,
  };
}

/**
 * Format detailed questions with answers for results view
 */
export function formatDetailedQuestions(questions: Array<typeof quickfireQuestions.$inferSelect>) {
  return questions.map((q) => ({
    id: q.id,
    questionNumber: q.questionNumber,
    questionText: q.questionText,
    options: q.options as QuestionOption[],
    correctAnswer: q.correctAnswer,
    studentAnswer: q.studentAnswer,
    isCorrect: q.isCorrect,
    aiExplanation: q.aiExplanation,
    marks: q.marks,
    isFlagged: q.isFlagged,
    answeredAt: q.answeredAt?.toISOString() ?? null,
  }));
}
