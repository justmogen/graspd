// src/db/quickfire.schema.ts

import {
  pgTable,
  uuid,
  text,
  integer,
  timestamp,
  pgEnum,
  index,
  jsonb,
  boolean,
  numeric,
  unique,
} from 'drizzle-orm/pg-core';
import { subjectEnum } from './schema.ts';

// ─── QuickFire Enums ──────────────────────────────────────────────

export const difficultyEnum = pgEnum('quickfire_difficulty', ['easy', 'medium', 'hard']);

export const sessionStatusEnum = pgEnum('quickfire_session_status', [
  'in_progress',
  'completed',
  'abandoned',
  'timed_out',
]);

export const questionTypeEnum = pgEnum('quickfire_question_type', ['multiple_choice']);

// ─── QuickFire Sessions ───────────────────────────────────────────

export const quickfireSessions = pgTable(
  'quickfire_sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id').notNull(),

    // Session Config
    subject: subjectEnum('subject').notNull(),
    grade: integer('grade').notNull(),
    difficulty: difficultyEnum('difficulty').notNull(),
    timerMinutes: integer('timer_minutes').notNull(),
    questionCount: integer('question_count').notNull().default(15),

    // Session Lifecycle
    status: sessionStatusEnum('status').notNull().default('in_progress'),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    timeSpentSeconds: integer('time_spent_seconds'),

    // Scoring Results
    scorePercentage: numeric('score_percentage', { precision: 5, scale: 2 }),
    totalMarks: integer('total_marks'),
    earnedMarks: numeric('earned_marks', { precision: 6, scale: 2 }),

    // Metadata
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_quickfire_sessions_user_id').on(t.userId),
    index('idx_quickfire_sessions_status').on(t.status),
    index('idx_quickfire_sessions_subject_grade').on(t.grade, t.subject),
  ],
).enableRLS();

// ─── QuickFire Questions ──────────────────────────────────────────

export const quickfireQuestions = pgTable(
  'quickfire_questions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    sessionId: uuid('session_id')
      .notNull()
      .references(() => quickfireSessions.id, { onDelete: 'cascade' }),

    // Question Content
    questionNumber: integer('question_number').notNull(),
    questionText: text('question_text').notNull(),
    questionType: questionTypeEnum('question_type').notNull().default('multiple_choice'),

    // Multiple Choice Options
    options: jsonb('options').notNull(), // [{ "id": "A", "text": "6 hours" }, ...]
    correctAnswer: text('correct_answer').notNull(),

    // Question Metadata
    marks: integer('marks').notNull().default(5),
    bloomLevel: integer('bloom_level'), // 1-6
    subStrand: text('sub_strand'),
    sourceChunkId: uuid('source_chunk_id'),

    // Student Response
    studentAnswer: text('student_answer'),
    isFlagged: boolean('is_flagged').notNull().default(false),
    timeSpentSeconds: integer('time_spent_seconds'),

    // Immediate Evaluation
    isCorrect: boolean('is_correct'),
    aiExplanation: text('ai_explanation'),
    evaluatedAt: timestamp('evaluated_at', { withTimezone: true }),

    // Timestamps
    answeredAt: timestamp('answered_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_quickfire_questions_session').on(t.sessionId),
    index('idx_quickfire_questions_number').on(t.sessionId, t.questionNumber),
  ],
).enableRLS();

// ─── QuickFire Hints ──────────────────────────────────────────────

export const quickfireHints = pgTable(
  'quickfire_hints',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    questionId: uuid('question_id')
      .notNull()
      .references(() => quickfireQuestions.id, { onDelete: 'cascade' }),

    // Hint Content
    hintNumber: integer('hint_number').notNull(),
    hintText: text('hint_text').notNull(),

    // Full Solution
    isSolution: boolean('is_solution').notNull().default(false),

    // Metadata
    generatedAt: timestamp('generated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_quickfire_hints_question').on(t.questionId),
    unique('unique_question_hint_number').on(t.questionId, t.hintNumber),
  ],
).enableRLS();
