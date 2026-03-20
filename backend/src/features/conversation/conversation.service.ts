import { eq, asc, count } from 'drizzle-orm';
import db from '../../db/client.ts';
import { conversationMessages } from '../../db/conversation.schema.ts';
import { getSession, autoGenerateSessionTitle } from '../session/session.service.ts';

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
  // Save the conversation messages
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

  // After the first exchange, generate an AI-powered session name
  // Check if this is the first message (count = 2 after insert: 1 user + 1 assistant)
  const [messageCount] = await db
    .select({ total: count(conversationMessages.id) })
    .from(conversationMessages)
    .where(eq(conversationMessages.sessionId, sessionId));

  if (messageCount?.total === 2) {
    // This is the first exchange - auto-generate AI title asynchronously
    // (function fetches topology context internally)
    void autoGenerateSessionTitle(sessionId, userContent, assistantContent);
  }
}
