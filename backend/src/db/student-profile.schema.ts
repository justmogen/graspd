/**
 * Profile is created once at onboarding completion.
 * userId maps to Supabase auth.users(id) — stored as text to avoid
 * cross-database FK constraints with Supabase's internal auth schema.
 */

import { pgTable, uuid, text, integer, timestamp, pgEnum, index } from 'drizzle-orm/pg-core';

/**
 * Derived from the student's grade at write time.
 * Never asked directly in the UI — computed by deriveCurriculumType().
 */
export const curriculumTypeEnum = pgEnum('curriculum_type', [
  'cbc_primary', // Grade 1–6
  'cbc_junior_secondary', // Grade 7–9
  'kcse_secondary', // Form 1–4 / Grade 10–12
]);

export const learningGoalEnum = pgEnum('learning_goal', [
  'deep_understanding', // → default_mode: deep_dive
  'exam_readiness', // → default_mode: quickfire
  'both', // → default_mode: deep_dive (quickfire suggested as secondary)
]);

/**
 * Derived from learningGoal on profile creation.
 * Can be manually overridden in Settings without changing the goal.
 */
export const defaultModeEnum = pgEnum('default_mode', ['deep_dive', 'quickfire']);

/**
 * Internal only — never exposed in student-facing Settings.
 * Changed only by admin action.
 */
export const studentRoleEnum = pgEnum('student_role', ['student', 'admin']);

export const studentProfiles = pgTable(
  'student_profiles',
  {
    id: uuid('id').primaryKey().defaultRandom(),

    // ── Auth identity — populated from Supabase JWT only; never user-submitted ──
    userId: text('user_id').notNull().unique(), // JWT sub claim (Supabase auth UUID)
    email: text('email').notNull().unique(), // JWT email claim

    // ── Onboarding page 1 — name
    firstName: text('first_name').notNull(),
    lastName: text('last_name'), // nullable; optional at onboarding

    // ── Onboarding page 2 — school + grade
    schoolName: text('school_name'),
    grade: integer('grade'),
    curriculumType: curriculumTypeEnum('curriculum_type'), // auto-derived from grade

    // ── Onboarding page 3 — primary goal
    learningGoal: learningGoalEnum('learning_goal'),
    defaultMode: defaultModeEnum('default_mode'), // derived from learningGoal; overridable

    // ── System
    role: studentRoleEnum('role').notNull().default('student'),

    onboardingCompletedAt: timestamp('onboarding_completed_at', { withTimezone: true }),
    lastActiveAt: timestamp('last_active_at', { withTimezone: true }),

    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('idx_student_profiles_user_id').on(t.userId),
    index('idx_student_profiles_email').on(t.email),
  ],
).enableRLS();
