import { pgTable, uuid, text, timestamp, index } from 'drizzle-orm/pg-core';
import { studentProfiles } from './student-profile.schema.ts';

export const studentWorkspaces = pgTable(
  'student_workspaces',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    studentId: text('student_id')
      .notNull()
      .references(() => studentProfiles.userId, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    description: text('description'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_workspaces_student_id').on(t.studentId),
    index('idx_workspaces_created_at').on(t.createdAt),
  ],
).enableRLS();

export const workspaceSources = pgTable(
  'workspace_sources',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    workspaceId: uuid('workspace_id')
      .notNull()
      .references(() => studentWorkspaces.id, { onDelete: 'cascade' }),
    sourceName: text('source_name').notNull(),
    sourceType: text('source_type').notNull(),
    sourceUrl: text('source_url'),
    contentText: text('content_text'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('idx_workspace_sources_workspace_id').on(t.workspaceId)],
).enableRLS();

export const workspaceChatMessages = pgTable(
  'workspace_chat_messages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    workspaceId: uuid('workspace_id')
      .notNull()
      .references(() => studentWorkspaces.id, { onDelete: 'cascade' }),
    role: text('role').notNull(), // 'user' | 'assistant'
    content: text('content').notNull(),
    sourceReferences: text('source_references'), // JSON array string
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_workspace_messages_workspace_id').on(t.workspaceId),
    index('idx_workspace_messages_created_at').on(t.workspaceId, t.createdAt),
  ],
).enableRLS();
