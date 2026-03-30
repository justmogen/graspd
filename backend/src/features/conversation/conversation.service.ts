import { and, asc, count, desc, eq, inArray, lt, or } from 'drizzle-orm';
import db from '../../db/client.ts';
import { conversationMessages } from '../../db/conversation.schema.ts';
import { conversations } from '../../db/conversations.schema.ts';
import { studentProfiles } from '../../db/student-profile.schema.ts';
import { curriculumTopics } from '../../db/schema.ts';
import { AppError } from '../../lib/AppError.ts';
import { buildParsedAssistantContent } from './parsed-content.ts';

export function isConversationBeforeCursor(
  row: { createdAt: Date; id: string },
  cursor: { createdAt: Date; id: string },
): boolean {
  if (row.createdAt.getTime() < cursor.createdAt.getTime()) return true;
  if (row.createdAt.getTime() > cursor.createdAt.getTime()) return false;
  return row.id < cursor.id;
}

async function ensureConversationOwnership(userId: string, conversationId: string) {
  const conversation = await db.query.conversations.findFirst({
    where: and(eq(conversations.id, conversationId), eq(conversations.userId, userId)),
    columns: { id: true },
  });

  if (!conversation) {
    throw AppError.notFound('Conversation not found.');
  }
}

async function resolveStudentGrade(userId: string, fallbackGrade?: number): Promise<number> {
  const profile = await db.query.studentProfiles.findFirst({
    where: eq(studentProfiles.userId, userId),
    columns: { grade: true },
  });

  if (profile?.grade) {
    return profile.grade;
  }

  if (typeof fallbackGrade === 'number') {
    return fallbackGrade;
  }

  throw AppError.badRequest(
    'Complete your profile (grade required) before creating a conversation.',
  );
}

async function validateTopicBelongsToSubject(subjectId: string, topicId: string) {
  const topic = await db.query.curriculumTopics.findFirst({
    where: and(eq(curriculumTopics.id, topicId), eq(curriculumTopics.subjectId, subjectId)),
    columns: { id: true },
  });

  if (!topic) {
    throw AppError.badRequest('Topic does not belong to the selected subject.');
  }
}

async function resolveTopicForConversation(
  subjectId: string,
  grade: number,
  topicId?: string,
): Promise<string> {
  if (topicId) {
    await validateTopicBelongsToSubject(subjectId, topicId);
    return topicId;
  }

  const fallbackTopic = await db.query.curriculumTopics.findFirst({
    where: and(
      eq(curriculumTopics.subjectId, subjectId),
      eq(curriculumTopics.grade, grade),
      eq(curriculumTopics.isActive, true),
    ),
    columns: { id: true },
    orderBy: [asc(curriculumTopics.sortOrder), asc(curriculumTopics.name)],
  });

  if (!fallbackTopic) {
    throw AppError.badRequest('No active topics found for this subject and grade.');
  }

  return fallbackTopic.id;
}

export async function createConversation(input: {
  userId: string;
  mode: 'deep_dive' | 'quickfire';
  subjectId: string;
  topicId?: string;
  title?: string;
  grade?: number;
}) {
  const grade = await resolveStudentGrade(input.userId, input.grade);
  const topicId = await resolveTopicForConversation(input.subjectId, grade, input.topicId);

  const [conversation] = await db
    .insert(conversations)
    .values({
      userId: input.userId,
      mode: input.mode,
      grade,
      subjectId: input.subjectId,
      topicId,
      title: input.title?.trim() || null,
    })
    .returning();

  if (!conversation) {
    throw AppError.pipeline('Conversation insert returned no rows.');
  }

  return conversation;
}

export async function listConversations(input: { userId: string; limit: number; cursor?: string }) {
  const conditions = [eq(conversations.userId, input.userId)];

  if (input.cursor) {
    const cursorRow = await db.query.conversations.findFirst({
      where: and(eq(conversations.id, input.cursor), eq(conversations.userId, input.userId)),
      columns: { id: true, createdAt: true },
    });

    if (cursorRow) {
      conditions.push(
        or(
          lt(conversations.createdAt, cursorRow.createdAt),
          and(eq(conversations.createdAt, cursorRow.createdAt), lt(conversations.id, cursorRow.id)),
        )!,
      );
    }
  }

  const rows = await db
    .select({
      id: conversations.id,
      userId: conversations.userId,
      mode: conversations.mode,
      grade: conversations.grade,
      subjectId: conversations.subjectId,
      topicId: conversations.topicId,
      title: conversations.title,
      endedAt: conversations.endedAt,
      createdAt: conversations.createdAt,
      updatedAt: conversations.updatedAt,
    })
    .from(conversations)
    .where(and(...conditions))
    .orderBy(desc(conversations.createdAt), desc(conversations.id))
    .limit(input.limit);

  if (rows.length === 0) {
    return [];
  }

  const conversationIds = rows.map((row) => row.id);

  const counts = await db
    .select({
      conversationId: conversationMessages.conversationId,
      total: count(conversationMessages.id),
    })
    .from(conversationMessages)
    .where(inArray(conversationMessages.conversationId, conversationIds))
    .groupBy(conversationMessages.conversationId);

  const countsMap = new Map(counts.map((item) => [item.conversationId, item.total]));

  return rows.map((row) => ({
    ...row,
    messageCount: countsMap.get(row.id) ?? 0,
  }));
}

export async function getConversation(userId: string, conversationId: string) {
  const conversation = await db.query.conversations.findFirst({
    where: and(eq(conversations.id, conversationId), eq(conversations.userId, userId)),
  });

  if (!conversation) {
    throw AppError.notFound('Conversation not found.');
  }

  return conversation;
}

export async function deleteConversation(userId: string, conversationId: string) {
  await ensureConversationOwnership(userId, conversationId);
  await db.delete(conversations).where(eq(conversations.id, conversationId));
}

// Fetch messages for a conversation.
export async function getMessages(userId: string, conversationId: string) {
  await ensureConversationOwnership(userId, conversationId);

  return db.query.conversationMessages.findMany({
    where: eq(conversationMessages.conversationId, conversationId),
    orderBy: [asc(conversationMessages.createdAt)],
  });
}

export async function truncateMessagesFrom(
  userId: string,
  conversationId: string,
  fromMessageId: string,
) {
  await ensureConversationOwnership(userId, conversationId);

  const orderedMessages = await db.query.conversationMessages.findMany({
    where: eq(conversationMessages.conversationId, conversationId),
    columns: { id: true },
    orderBy: [asc(conversationMessages.createdAt), asc(conversationMessages.id)],
  });

  const idsToDelete = getTruncationIdsFromAnchor(
    orderedMessages.map((message) => message.id),
    fromMessageId,
  );

  if (idsToDelete.length === 0) {
    throw AppError.notFound('Message not found in this conversation.');
  }

  await db.delete(conversationMessages).where(inArray(conversationMessages.id, idsToDelete));
}

export function getTruncationIdsFromAnchor(
  orderedMessageIds: string[],
  fromMessageId: string,
): string[] {
  const anchorIndex = orderedMessageIds.indexOf(fromMessageId);
  if (anchorIndex < 0) return [];
  return orderedMessageIds.slice(anchorIndex);
}

// Fire-and-forget — caller does: void saveExchange(...)
export async function saveExchange(
  userId: string,
  conversationId: string,
  userContent: string,
  assistantContent: string,
  meta?: {
    intent: string;
    intentConfidence?: number;
    chunks: number;
    latencyMs: number;
    wideningLevel?: 'exact_topic' | 'subject_grade' | 'grade_all_subjects' | 'none';
    contextMode?: 'general' | 'subject' | 'topic';
    firstExchange?: boolean;
  },
  options?: {
    idempotencyKey?: string;
  },
) {
  await ensureConversationOwnership(userId, conversationId);

  const baseIdempotencyKey = options?.idempotencyKey?.trim();
  const parsedAssistantContent = JSON.stringify(buildParsedAssistantContent(assistantContent));

  const inserted = await db.transaction(async (tx) => {
    const rows = [
      {
        conversationId,
        role: 'user' as const,
        content: userContent,
        idempotencyKey: baseIdempotencyKey ? `${baseIdempotencyKey}:user` : null,
      },
      {
        conversationId,
        role: 'assistant' as const,
        content: assistantContent,
        metadata: meta ? JSON.stringify(meta) : null,
        parsedContent: parsedAssistantContent,
        idempotencyKey: baseIdempotencyKey ? `${baseIdempotencyKey}:assistant` : null,
      },
    ];

    if (baseIdempotencyKey) {
      return tx
        .insert(conversationMessages)
        .values(rows)
        .onConflictDoNothing()
        .returning({ id: conversationMessages.id });
    }

    return tx.insert(conversationMessages).values(rows).returning({ id: conversationMessages.id });
  });

  // Duplicate retry detected by idempotency key. Nothing else to do.
  if (baseIdempotencyKey && inserted.length === 0) {
    return;
  }
}
