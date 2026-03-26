import {
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  jsonb,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

import { curriculumSubjects } from './schema.ts';
import { conversations } from './conversations.schema.ts';

export const learningAnalyticsEvents = pgTable(
  'learning_analytics_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id').notNull(),
    clientEventId: text('client_event_id').notNull(),
    eventName: text('event_name').notNull(),
    eventCategory: text('event_category').notNull(),
    conversationId: uuid('session_id').references(() => conversations.id, { onDelete: 'set null' }),
    subjectId: uuid('subject_id').references(() => curriculumSubjects.id, { onDelete: 'set null' }),
    grade: integer('grade'),
    occurredAt: timestamp('occurred_at', { withTimezone: true }).notNull(),
    payload: jsonb('payload').notNull().default({}),
    receivedAt: timestamp('received_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('ux_learning_analytics_user_client_event').on(t.userId, t.clientEventId),
    index('idx_learning_analytics_user_received').on(t.userId, t.receivedAt),
    index('idx_learning_analytics_session_event').on(t.conversationId, t.eventName),
    index('idx_learning_analytics_category').on(t.eventCategory),
  ],
).enableRLS();
