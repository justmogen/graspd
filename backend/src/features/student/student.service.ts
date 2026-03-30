/**
 * Key rules:
 *   - curriculumType is always derived from grade — never client-supplied.
 *   - defaultMode is derived from learningGoal unless explicitly overridden.
 *   - userId and email come exclusively from the verified JWT via req.auth.
 */

import { eq } from 'drizzle-orm';
import db from '../../db/client.ts';
import { studentProfiles } from '../../db/student-profile.schema.ts';
import { payments, subscriptions } from '../../db/schema.ts';
import { AppError } from '../../lib/AppError.ts';
import { supabase } from '../../lib/supabase.ts';
import { posthog } from '../../platform/observability/posthog.ts';
import type { CreateProfileInput, UpdateProfileInput } from './student.schema.ts';

// Derive narrow types from the Drizzle schema — single source of truth.
type CurriculumType = NonNullable<typeof studentProfiles.$inferInsert.curriculumType>;
type DefaultMode = NonNullable<typeof studentProfiles.$inferInsert.defaultMode>;
type LearningGoal = NonNullable<typeof studentProfiles.$inferInsert.learningGoal>;

function deriveCurriculumType(grade: number): CurriculumType {
  if (grade <= 6) return 'cbc_primary';
  if (grade <= 9) return 'cbc_junior_secondary';
  return 'kcse_secondary';
}

function deriveDefaultMode(goal: LearningGoal): DefaultMode {
  return goal === 'exam_readiness' ? 'quickfire' : 'deep_dive';
}

/**
 * Returns the student profile for the given Supabase userId.
 * Throws 404 if no profile exists — this is the onboarding gate signal.
 */
export async function getProfile(userId: string) {
  const profile = await db.query.studentProfiles.findFirst({
    where: eq(studentProfiles.userId, userId),
  });

  if (!profile) {
    throw AppError.notFound('Student profile not found.');
  }

  // Fire-and-forget: keep lastActiveAt fresh without blocking the response.
  void db
    .update(studentProfiles)
    .set({ lastActiveAt: new Date() })
    .where(eq(studentProfiles.userId, userId));

  return profile;
}

/**
 * Creates a new student profile from onboarding form data.
 * Derives curriculumType and defaultMode server-side.
 * Throws 409 if a profile already exists for this user.
 */
export async function createProfile(userId: string, email: string, data: CreateProfileInput) {
  // Check by userId first — catches the "submit twice" double-tap case.
  const byUserId = await db.query.studentProfiles.findFirst({
    where: eq(studentProfiles.userId, userId),
    columns: { id: true },
  });

  if (byUserId) {
    throw AppError.conflict('A profile already exists for this account.');
  }

  // Check by email — guards against orphaned profiles left behind when a
  // Supabase auth user is deleted without the cascade trigger being in place
  // (migration 0005 adds the trigger; this handles pre-existing orphans).
  const byEmail = await db.query.studentProfiles.findFirst({
    where: eq(studentProfiles.email, email),
    columns: { id: true, userId: true },
  });

  if (byEmail) {
    if (byEmail.userId === userId) {
      // Same user, same email — duplicate submission.
      throw AppError.conflict('A profile already exists for this account.');
    }
    // Different userId → orphaned profile from a deleted auth user.
    // Safe to delete: the auth identity no longer exists.
    await db.delete(studentProfiles).where(eq(studentProfiles.email, email));
  }

  const now = new Date();

  const [created] = await db
    .insert(studentProfiles)
    .values({
      userId,
      email,
      firstName: data.firstName,
      lastName: data.lastName ?? null,
      schoolName: data.schoolName ?? null,
      grade: data.grade,
      curriculumType: deriveCurriculumType(data.grade),
      learningGoal: data.learningGoal,
      defaultMode: deriveDefaultMode(data.learningGoal),
      onboardingCompletedAt: now,
      lastActiveAt: now,
    })
    .returning();

  if (!created) {
    throw new AppError(500, 'INTERNAL_ERROR', 'Failed to insert student profile into database.');
  }

  posthog.capture({
    distinctId: userId,
    event: 'user_signed_up',
    properties: {
      email,
      grade: data.grade,
      curriculumType: created.curriculumType,
      learningGoal: data.learningGoal,
    },
  });

  return created;
}

/**
 * Partially updates a student profile.
 * Grade change automatically re-derives curriculumType.
 * learningGoal change re-derives defaultMode unless defaultMode is also explicitly set.
 */
export async function updateProfile(userId: string, data: UpdateProfileInput) {
  const updates: Partial<typeof studentProfiles.$inferInsert> = {
    updatedAt: new Date(),
    lastActiveAt: new Date(),
  };

  if (data.firstName !== undefined) updates.firstName = data.firstName;
  if ('lastName' in data) updates.lastName = data.lastName ?? null;
  if ('schoolName' in data) updates.schoolName = data.schoolName ?? null;

  if (data.grade !== undefined) {
    updates.grade = data.grade;
    updates.curriculumType = deriveCurriculumType(data.grade);
  }

  if (data.learningGoal !== undefined) {
    updates.learningGoal = data.learningGoal;
    // Only auto-update defaultMode if the caller didn't also explicitly set it
    if (data.defaultMode === undefined) {
      updates.defaultMode = deriveDefaultMode(data.learningGoal);
    }
  }

  // Explicit defaultMode override (can be set independently of learningGoal)
  if (data.defaultMode !== undefined) {
    updates.defaultMode = data.defaultMode;
  }

  const [updated] = await db
    .update(studentProfiles)
    .set(updates)
    .where(eq(studentProfiles.userId, userId))
    .returning();

  if (!updated) {
    throw AppError.notFound('Student profile not found.');
  }

  return updated;
}

/**
 * Permanently deletes the Supabase auth user for this account.
 * The `handle_auth_user_deleted` DB trigger cascades and removes the
 * matching student_profiles row automatically.
 * Before deletion, manually clean up any related data that doesn't 
 * natively cascade (like billing).
 */
export async function deleteAccount(userId: string) {
  // Manual cascade for tables connected via text IDs instead of native auth.users FKs
  await db.delete(subscriptions).where(eq(subscriptions.userId, userId));
  await db.delete(payments).where(eq(payments.userId, userId));

  const { error } = await supabase.auth.admin.deleteUser(userId);

  if (error) {
    throw AppError.badRequest(`Failed to delete account: ${error.message}`);
  }
}
