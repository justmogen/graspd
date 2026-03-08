/**
 * conversation.service.ts — DB queries for conversation_messages.
 */

import { eq, asc, and } from 'drizzle-orm';
import db from '../../db/client.ts';
import { conversationMessages } from '../../db/conversation.schema.ts';
import { studentSessions } from '../../db/session.schema.ts';
import { AppError } from '../../lib/AppError.ts';

// ─── Fetch messages for a session ─────────────────────────────────────────────

export async function getMessages(userId: string, sessionId: string) {
  // Security: verify the session belongs to this user before returning messages.
  // Belt-and-suspenders on top of DB-level RLS.
  const [session] = await db
    .select({ id: studentSessions.id })
    .from(studentSessions)
    .where(and(eq(studentSessions.id, sessionId), eq(studentSessions.userId, userId)))
    .limit(1);

  if (!session) throw AppError.notFound('Session not found.');

  return db
    .select()
    .from(conversationMessages)
    .where(eq(conversationMessages.sessionId, sessionId))
    .orderBy(asc(conversationMessages.createdAt));
}

// ─── Save a user+assistant exchange ──────────────────────────────────────────
// Called by rag.controller.ts after the stream completes.
// Fire-and-forget — caller does: void saveExchange(...)

export async function saveExchange(
  sessionId: string,
  userContent: string,
  assistantContent: string,
  meta?: { intent: string; chunks: number; latencyMs: number },
) {
  await db.insert(conversationMessages).values([
    {
      sessionId,
      role: 'user',
      content: userContent,
    },
    {
      sessionId,
      role: 'assistant',
      content: assistantContent,
      metadata: meta ? JSON.stringify(meta) : null,
    },
  ]);
}
