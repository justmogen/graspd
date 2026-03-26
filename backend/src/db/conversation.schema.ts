// src/db/conversation.schema.ts

import { pgTable, uuid, text, timestamp, index, uniqueIndex } from 'drizzle-orm/pg-core';
import { conversations } from './conversations.schema.ts';

// ─── Conversation messages ────────────────────────────────────────────────────
// One row per turn (user or assistant). A session has many messages.
// Cascade-deleted when the parent session is deleted.

export const conversationMessages = pgTable(
  'conversation_messages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    conversationId: uuid('session_id')
      .notNull()
      .references(() => conversations.id, { onDelete: 'cascade' }),
    role: text('role', { enum: ['user', 'assistant'] }).notNull(),
    content: text('content').notNull(),
    idempotencyKey: text('idempotency_key'),
    metadata: text('metadata'), // JSON string: { intent, chunks, latencyMs }
    parsedContent: text('parsed_content'), // JSON string: parsed assistant rich blocks
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_messages_session').on(t.conversationId),
    index('idx_messages_session_created').on(t.conversationId, t.createdAt),
    uniqueIndex('uq_messages_session_idempotency').on(t.conversationId, t.idempotencyKey),
  ],
).enableRLS();
