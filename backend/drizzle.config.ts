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
    './src/db/analytics.schema.ts', // learning_analytics_events
  ],
  out: './drizzle', // Where the migration history lives
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
  verbose: true,
  strict: true,
});
