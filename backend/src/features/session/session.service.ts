/**
 * session.service.ts — DB queries for student_sessions.
 *
 * Grade is always fetched from the student profile here.
 * The client never supplies it — prevents grade spoofing.
 */

import { eq, and, lt, desc } from 'drizzle-orm';
import db from '../../db/client.ts';
import { studentSessions } from '../../db/session.schema.ts';
import { studentProfiles } from '../../db/student-profile.schema.ts';
import { AppError } from '../../lib/AppError.ts';
import type {
  CreateSessionInput,
  UpdateSessionInput,
  ListSessionsQuery,
} from './session.schema.ts';

// ─── Fetch profile grade (used internally) ────────────────────────────────────

async function getStudentGrade(userId: string): Promise<number> {
  const [profile] = await db
    .select({ grade: studentProfiles.grade })
    .from(studentProfiles)
    .where(eq(studentProfiles.userId, userId))
    .limit(1);

  if (!profile?.grade) {
    throw AppError.badRequest('Complete your profile (grade required) before starting a session.');
  }
  return profile.grade;
}

// ─── Create ───────────────────────────────────────────────────────────────────

export async function createSession(userId: string, data: CreateSessionInput) {
  const grade = await getStudentGrade(userId);

  const [session] = await db
    .insert(studentSessions)
    .values({
      userId,
      grade,
      mode: data.mode,
      subject: data.subject,
      // Auto-generate a title so the dashboard can show something meaningful
      title: `${data.subject} – ${data.mode === 'deep_dive' ? 'Deep Dive' : 'Quickfire'}`,
    })
    .returning();

  return session;
}

// ─── Get single session ───────────────────────────────────────────────────────

export async function getSession(userId: string, sessionId: string) {
  const [session] = await db
    .select()
    .from(studentSessions)
    .where(
      and(
        eq(studentSessions.id, sessionId),
        eq(studentSessions.userId, userId), // security: users can only see their own sessions
      ),
    )
    .limit(1);

  if (!session) throw AppError.notFound('Session not found.');
  return session;
}

// ─── List sessions (cursor-based pagination) ──────────────────────────────────

export async function listSessions(userId: string, query: ListSessionsQuery) {
  const conditions = [eq(studentSessions.userId, userId)];

  // If cursor is provided, only return sessions created before that session
  if (query.cursor) {
    const [cursorRow] = await db
      .select({ createdAt: studentSessions.createdAt })
      .from(studentSessions)
      .where(eq(studentSessions.id, query.cursor))
      .limit(1);

    if (cursorRow) {
      conditions.push(lt(studentSessions.createdAt, cursorRow.createdAt));
    }
  }

  return db
    .select()
    .from(studentSessions)
    .where(and(...conditions))
    .orderBy(desc(studentSessions.createdAt))
    .limit(query.limit);
}

// ─── Update (title or end session) ───────────────────────────────────────────

export async function updateSession(userId: string, sessionId: string, data: UpdateSessionInput) {
  // Verify ownership before updating
  await getSession(userId, sessionId);

  const patch: Partial<typeof studentSessions.$inferInsert> = {};
  if (data.title !== undefined) patch.title = data.title;
  if (data.ended === true) patch.endedAt = new Date();
  if (data.activeSubStrandId !== undefined) patch.activeSubStrandId = data.activeSubStrandId;
  if (data.activeSubStrandLabel !== undefined)
    patch.activeSubStrandLabel = data.activeSubStrandLabel;

  patch.updatedAt = new Date();

  const [updated] = await db
    .update(studentSessions)
    .set(patch)
    .where(and(eq(studentSessions.id, sessionId), eq(studentSessions.userId, userId)))
    .returning();

  return updated;
}
