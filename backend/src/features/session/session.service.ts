/**
 * session.service.ts — DB queries for student_sessions.
 *
 * Grade is always fetched from the student profile here.
 * The client never supplies it — prevents grade spoofing.
 */

import { eq, and, lt, desc, gte } from 'drizzle-orm';
import { generateText } from 'ai';
import db from '../../db/client.ts';
import { studentSessions } from '../../db/session.schema.ts';
import { studentProfiles } from '../../db/student-profile.schema.ts';
import { conversationMessages } from '../../db/conversation.schema.ts';
import { AppError } from '../../lib/AppError.ts';
import { textModel } from '../rag/models.ts';
import type { CreateSessionInput, ListSessionsQuery } from './session.schema.ts';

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

  // Initial title - AI will rename after first message exchange
  const initialTitle = data.subStrandLabel
    ? cleanLabel(data.subStrandLabel)
    : (data.title ?? `${data.subject.replace(/_/g, ' ')} session`);

  const [session] = await db
    .insert(studentSessions)
    .values({
      userId,
      grade,
      mode: data.mode,
      subject: data.subject,
      title: initialTitle,
      activeSubStrandId: data.subStrandId ?? null,
      activeSubStrandLabel: data.subStrandLabel ?? null,
    })
    .returning();

  if (!session) throw new Error('Session insert returned no rows.');
  return session;
}

/**
 * Auto-generate an AI-powered session title and save it to the database.
 * Called after the first message exchange to create unique, descriptive session names.
 *
 * Uses Groq Llama to analyze the conversation and generate a concise title (max 50 chars).
 * Examples: "Photosynthesis Process", "Solving Quadratic Equations", "Kenyan Independence Timeline"
 */
export async function autoGenerateSessionTitle(
  sessionId: string,
  userMessage: string,
  assistantMessage: string,
  subject: string,
): Promise<void> {
  try {
    // Generate AI title
    const { text } = await generateText({
      model: textModel,
      prompt: `Generate a very short, descriptive title (max 50 characters) for this tutoring conversation about ${subject}.

Student question: "${userMessage.slice(0, 200)}"
Tutor response: "${assistantMessage.slice(0, 200)}"

Return ONLY the title, nothing else. Make it specific to what the student is learning about, not generic.
Examples: "Photosynthesis Process", "Solving Quadratic Equations", "Kenyan Independence Timeline"`,
      maxOutputTokens: 30,
    });

    const title = text.trim().replace(/^["']|["']$/g, ''); // Remove quotes if present

    // Update DB
    await db
      .update(studentSessions)
      .set({ title, updatedAt: new Date() })
      .where(eq(studentSessions.id, sessionId));

    console.log(`[session] Auto-generated title for ${sessionId}: "${title}"`);
  } catch (error) {
    console.error('[session] Failed to auto-generate title:', error);
    // Fallback: use subject name if AI fails
    const fallbackTitle = `${subject.replace(/_/g, ' ')} session`;
    await db
      .update(studentSessions)
      .set({ title: fallbackTitle, updatedAt: new Date() })
      .where(eq(studentSessions.id, sessionId));
  }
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
