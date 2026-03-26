import { eq, and, lt, desc, gte, asc, count, sql } from 'drizzle-orm';
import { generateText } from 'ai';
import db from '../../db/client.ts';
import { studentSessions } from '../../db/session.schema.ts';
import { studentProfiles } from '../../db/student-profile.schema.ts';
import { conversationMessages } from '../../db/conversation.schema.ts';
import { curriculumTopics } from '../../db/schema.ts';
import { AppError } from '../../lib/AppError.ts';
import {
  buildAutoTitlePrompt,
  normalizeAutoTitle,
  isWeakAutoTitle,
  deriveTitleFromUserMessage,
} from '../../prompts/session/auto-title.ts';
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

// Resolve the concrete topic used to anchor session metadata/title.
async function resolveTopicContext(
  subjectId: string,
  grade: number,
  topicId?: string,
): Promise<{ topicId: string; topicName: string }> {
  if (topicId) {
    const [topic] = await db
      .select({ id: curriculumTopics.id, name: curriculumTopics.name })
      .from(curriculumTopics)
      .where(and(eq(curriculumTopics.id, topicId), eq(curriculumTopics.subjectId, subjectId)))
      .limit(1);

    if (!topic) {
      throw AppError.badRequest('Topic does not belong to the selected subject.');
    }

    return { topicId: topic.id, topicName: topic.name };
  }

  const [fallbackTopic] = await db
    .select({ id: curriculumTopics.id, name: curriculumTopics.name })
    .from(curriculumTopics)
    .where(
      and(
        eq(curriculumTopics.subjectId, subjectId),
        eq(curriculumTopics.grade, grade),
        eq(curriculumTopics.isActive, true),
      ),
    )
    .orderBy(asc(curriculumTopics.sortOrder), asc(curriculumTopics.name))
    .limit(1);

  if (!fallbackTopic) {
    throw AppError.badRequest('No active topics found for this subject and grade.');
  }

  return { topicId: fallbackTopic.id, topicName: fallbackTopic.name };
}

// Create session
export async function createSession(userId: string, data: CreateSessionInput) {
  const grade = await getStudentGrade(userId);

  // Fetch taxonomy names for initial title
  const { topicId, topicName } = await resolveTopicContext(data.subjectId, grade, data.topicId);

  // Initial title - AI will rename after first message exchange
  const initialTitle = data.title ?? topicName;

  const [session] = await db
    .insert(studentSessions)
    .values({
      userId,
      grade,
      mode: data.mode,
      subjectId: data.subjectId,
      topicId,
      title: initialTitle,
    })
    .returning();

  if (!session) throw AppError.pipeline('Session insert returned no rows.');
  return session;
}

export async function autoGenerateSessionTitle(
  sessionId: string,
  userMessage: string,
  assistantMessage: string,
  contextMode?: 'general' | 'subject' | 'topic',
): Promise<void> {
  try {
    // Fetch session owner for duplicate-title disambiguation.
    const [session] = await db
      .select({
        userId: studentSessions.userId,
        topicId: studentSessions.topicId,
      })
      .from(studentSessions)
      .where(eq(studentSessions.id, sessionId))
      .limit(1);

    if (!session) {
      return;
    }

    let topicName: string | undefined;
    if (contextMode !== 'general') {
      const [topic] = await db
        .select({ topicName: curriculumTopics.name })
        .from(curriculumTopics)
        .where(eq(curriculumTopics.id, session.topicId))
        .limit(1);
      topicName = topic?.topicName;
    }

    // Generate AI title
    const { text } = await generateText({
      model: textModel,
      prompt: buildAutoTitlePrompt({
        ...(topicName ? { topicName } : {}),
        userMessage,
        assistantMessage,
      }),
      maxOutputTokens: 30,
    });

    const rawTitle = typeof text === 'string' ? text : '';
    const normalized = normalizeAutoTitle(rawTitle);

    let title = normalized;
    if (isWeakAutoTitle(title, topicName)) {
      title = deriveTitleFromUserMessage(userMessage);
    }
    if (!title) {
      title = (topicName ?? 'Tutoring Session').slice(0, 50);
    }

    const [duplicate] = await db
      .select({ total: count(studentSessions.id) })
      .from(studentSessions)
      .where(
        and(
          eq(studentSessions.userId, session.userId),
          sql`${studentSessions.id} <> ${sessionId}`,
          sql`lower(${studentSessions.title}) = lower(${title})`,
        ),
      );

    const duplicateCount = duplicate?.total ?? 0;
    if (duplicateCount > 0) {
      const suffix = ` (${duplicateCount + 1})`;
      const maxBaseLen = Math.max(1, 50 - suffix.length);
      title = `${title.slice(0, maxBaseLen)}${suffix}`;
    }

    // Update DB
    await db
      .update(studentSessions)
      .set({ title, updatedAt: new Date() })
      .where(eq(studentSessions.id, sessionId));
  } catch (error) {
    console.error('[session] Failed to auto-generate title:', error);
    // Fallback: don't update title on error, leave initial title in place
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

  // conversation_messages rows are deleted by FK cascade on session delete.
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
