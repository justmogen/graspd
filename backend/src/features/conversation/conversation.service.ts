import { eq, asc } from 'drizzle-orm';
import db from '../../db/client.ts';
import { conversationMessages } from '../../db/conversation.schema.ts';
import { getSession } from '../session/session.service.ts';

// Fetch messages for a session (ownership check delegated to getSession)
export async function getMessages(userId: string, sessionId: string) {
  // Throws 404 if session doesn't exist or doesn't belong to this user
  await getSession(userId, sessionId);

  return db
    .select()
    .from(conversationMessages)
    .where(eq(conversationMessages.sessionId, sessionId))
    .orderBy(asc(conversationMessages.createdAt));
}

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
