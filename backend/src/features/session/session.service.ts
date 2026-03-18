/**
 * session.service.ts — DB queries for student_sessions.
 *
 * Grade is always fetched from the student profile here.
 * The client never supplies it — prevents grade spoofing.
 */

import { eq, and, lt, desc, isNull, gte, count } from 'drizzle-orm';
import db from '../../db/client.ts';
import { studentSessions } from '../../db/session.schema.ts';
import { studentProfiles } from '../../db/student-profile.schema.ts';
import { conversationMessages } from '../../db/conversation.schema.ts';
import { AppError } from '../../lib/AppError.ts';
import type {
  CreateSessionInput,
  ListSessionsQuery,
  FindOrCreateSessionInput,
} from './session.schema.ts';

// Fetch profile grade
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

/** Strip lesson counts and CBC numbering: "1.1 Importance of…" → "Importance of…" */
function cleanLabel(label: string): string {
  return label
    .replace(/\s*\(\d+\s+lessons?\)/i, '')
    .replace(/^\d+\.\d+\s+/, '')
    .trim();
}

// Create

export async function createSession(userId: string, data: CreateSessionInput) {
  const grade = await getStudentGrade(userId);

  const cleanTitle = data.subStrandLabel
    ? cleanLabel(data.subStrandLabel)
    : (data.title ?? `${data.subject} – ${data.mode === 'deep_dive' ? 'Deep Dive' : 'Quickfire'}`);

  // Calculate session numeral by strictly counting the exact context history
  const [existingCount] = await db
    .select({ total: count(studentSessions.id) })
    .from(studentSessions)
    .where(
      and(
        eq(studentSessions.userId, userId),
        eq(studentSessions.subject, data.subject),
        data.subStrandId
          ? eq(studentSessions.activeSubStrandId, data.subStrandId)
          : isNull(studentSessions.activeSubStrandId),
      ),
    );

  const sessionNumber = (existingCount?.total ?? 0) + 1;
  const finalTitle = sessionNumber > 1 ? `${cleanTitle} (Session ${sessionNumber})` : cleanTitle;

  const [session] = await db
    .insert(studentSessions)
    .values({
      userId,
      grade,
      mode: data.mode,
      subject: data.subject,
      title: finalTitle,
      activeSubStrandId: data.subStrandId ?? null,
      activeSubStrandLabel: data.subStrandLabel ?? null,
    })
    .returning();

  if (!session) throw new Error('Session insert returned no rows.');
  return session;
}

/**
 * Return the most recent open (not ended) session for a given sub-strand,
 * or create a new one.
 *
 * This prevents duplicate sessions when the student clicks the same
 * sub-strand multiple times.
 */
export async function findOrCreateSession(
  userId: string,
  data: FindOrCreateSessionInput,
): Promise<{ session: typeof studentSessions.$inferSelect; created: boolean }> {
  // Look for an existing open session — scoped to sub-strand or subject-level
  const [existing] = await db
    .select()
    .from(studentSessions)
    .where(
      and(
        eq(studentSessions.userId, userId),
        eq(studentSessions.subject, data.subject),
        data.subStrandId
          ? eq(studentSessions.activeSubStrandId, data.subStrandId)
          : isNull(studentSessions.activeSubStrandId),
        isNull(studentSessions.endedAt),
      ),
    )
    .orderBy(desc(studentSessions.createdAt))
    .limit(1);

  if (existing) return { session: existing, created: false };

  const session = await createSession(userId, data);
  return { session, created: true };
}

// Get single session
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

// ─── List sessions (cursor-based pagination)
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

export async function deleteSession(userId: string, sessionId: string) {
  // Try to find the session to ensure ownership
  const [session] = await db
    .select({ id: studentSessions.id })
    .from(studentSessions)
    .where(and(eq(studentSessions.id, sessionId), eq(studentSessions.userId, userId)))
    .limit(1);

  if (!session) {
    throw AppError.notFound('Session not found.');
  }

  // Delete associated chat messages first (assuming no cascade set up or to ensure clean)
  await db.delete(conversationMessages).where(eq(conversationMessages.sessionId, sessionId));

  // Delete the session
  await db.delete(studentSessions).where(eq(studentSessions.id, sessionId));

  return { success: true };
}

// ─ Truncate messages from a specific point (Edit feature)

export async function truncateSessionMessages(
  userId: string,
  sessionId: string,
  fromMsgId: string,
) {
  const [session] = await db
    .select({ id: studentSessions.id })
    .from(studentSessions)
    .where(and(eq(studentSessions.id, sessionId), eq(studentSessions.userId, userId)))
    .limit(1);

  if (!session) {
    throw AppError.notFound('Session not found.');
  }

  const [targetMsg] = await db
    .select({ createdAt: conversationMessages.createdAt })
    .from(conversationMessages)
    .where(
      and(eq(conversationMessages.sessionId, sessionId), eq(conversationMessages.id, fromMsgId)),
    )
    .limit(1);

  if (!targetMsg) {
    throw AppError.notFound('Message not found in this session.');
  }

  await db
    .delete(conversationMessages)
    .where(
      and(
        eq(conversationMessages.sessionId, sessionId),
        gte(conversationMessages.createdAt, targetMsg.createdAt),
      ),
    );

  return { success: true };
}
