/// <reference types="node" />
import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  // Array picks up all domain schemas; new schemas go here as you add them.
  schema: [
    './src/db/schema.ts', // curriculum content (documents, chunks, qa pairs, images)
    './src/db/student-profile.schema.ts', // user profiles
    './src/db/session.schema.ts', // student_sessions
    './src/db/conversation.schema.ts', // conversation_messages
    './src/db/lesson-plan.schema.ts', // lesson plans
    './src/db/workspace.schema.ts', // student_workspaces, workspace_sources, workspace_chat_messages
    './src/db/quickfire.schema.ts', // quickfire sessions, questions, hints
  ],
  out: './drizzle', // Where the migration history lives
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
  verbose: true,
  strict: true,
});
