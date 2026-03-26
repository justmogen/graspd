// src/db/conversations.schema.ts

import { pgTable, uuid, text, integer, timestamp, pgEnum, index } from 'drizzle-orm/pg-core';
import { curriculumSubjects, curriculumTopics } from './schema.ts';

// ─── Session mode ─────────────────────────────────────────────
export const sessionModeEnum = pgEnum('session_mode', ['deep_dive', 'quickfire']);

// ─── Conversations ──────────────────────────────────────────────────────────
export const conversations = pgTable(
  'student_sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id').notNull(), // Supabase auth UUID
    mode: sessionModeEnum('mode').notNull(),
    grade: integer('grade').notNull(),

    // UUID-based taxonomy (replaces old subject enum model)
    subjectId: uuid('subject_id')
      .notNull()
      .references(() => curriculumSubjects.id, { onDelete: 'restrict' }),
    topicId: uuid('topic_id')
      .notNull()
      .references(() => curriculumTopics.id, { onDelete: 'restrict' }),

    title: text('title'), // auto-generated after first message or user-set
    endedAt: timestamp('ended_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_sessions_user_id').on(t.userId),
    index('idx_sessions_user_created').on(t.userId, t.createdAt),
    index('idx_sessions_taxonomy').on(t.subjectId, t.topicId),
  ],
).enableRLS();
