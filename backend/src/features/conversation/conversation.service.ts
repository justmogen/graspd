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
  meta?: {
    intent: string;
    chunks: number;
    latencyMs: number;
    wideningLevel?: 'exact_topic' | 'subject_grade' | 'none';
  },
  options?: {
    idempotencyKey?: string;
  },
) {
  const baseIdempotencyKey = options?.idempotencyKey?.trim();

  const inserted = await db.transaction(async (tx) => {
    const rows = [
      {
        sessionId,
        role: 'user' as const,
        content: userContent,
        idempotencyKey: baseIdempotencyKey ? `${baseIdempotencyKey}:user` : null,
      },
      {
        sessionId,
        role: 'assistant' as const,
        content: assistantContent,
        metadata: meta ? JSON.stringify(meta) : null,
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
