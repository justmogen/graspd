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
    endedAt: timestamp('ended_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_sessions_user_id').on(t.userId),
    index('idx_sessions_user_created').on(t.userId, t.createdAt),
  ],
).enableRLS();

// ─── Messages ─────────────────────────────────────────────────
export const conversationMessages = pgTable(
  'conversation_messages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    sessionId: uuid('session_id')
      .notNull()
      .references(() => studentSessions.id, { onDelete: 'cascade' }),
    role: text('role').notNull(), // 'user' | 'assistant'
    content: text('content').notNull(),
    metadata: text('metadata'), // JSON string: intent, chunks used, latency
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_messages_session').on(t.sessionId),
    index('idx_messages_session_created').on(t.sessionId, t.createdAt),
  ],
).enableRLS();
