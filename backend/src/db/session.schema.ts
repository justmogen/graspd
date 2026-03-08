// src/db/session.schema.ts

import { pgTable, uuid, text, integer, timestamp, pgEnum, index } from 'drizzle-orm/pg-core';
import { subjectEnum } from './schema.ts';

// ─── Session mode ─────────────────────────────────────────────
export const sessionModeEnum = pgEnum('session_mode', ['deep_dive', 'quickfire']);

// ─── Sessions ─────────────────────────────────────────────────
export const studentSessions = pgTable(
  'student_sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id').notNull(), // Supabase auth UUID
    mode: sessionModeEnum('mode').notNull(),
    grade: integer('grade').notNull(),
    subject: subjectEnum('subject').notNull(),
    title: text('title'), // auto-generated or user-set
    activeSubStrandId: text('active_sub_strand_id'), // last selected topic (sub-strand) ID
    activeSubStrandLabel: text('active_sub_strand_label'), // human-readable label
    endedAt: timestamp('ended_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_sessions_user_id').on(t.userId),
    index('idx_sessions_user_created').on(t.userId, t.createdAt),
  ],
).enableRLS();
