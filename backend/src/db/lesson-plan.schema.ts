import { pgTable, uuid, text, integer, timestamp, index, jsonb } from 'drizzle-orm/pg-core';
import { subjectEnum } from './schema.ts';

export const lessonPlans = pgTable(
  'lesson_plans',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id').notNull(),
    title: text('title').notNull(),
    subject: subjectEnum('subject').notNull(),
    grade: integer('grade').notNull(),
    durationMinutes: integer('duration_minutes').default(40),
    resourcesNeeded: jsonb('resources_needed').$type<string[]>(),
    planType: text('plan_type').default('tutoring').notNull(), // 'tutoring' | 'quickfire' | 'exam' | 'general'
    status: text('status').default('active').notNull(), // 'active' | 'completed'
    scheduledAt: timestamp('scheduled_at', { withTimezone: true }), // when this lesson is scheduled
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_lesson_plans_user_id').on(t.userId),
    index('idx_lesson_plans_user_subject').on(t.userId, t.subject),
  ],
).enableRLS();
