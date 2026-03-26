/**
 * Pipeline per request:
 *   1. Validate input (grade, subjectId, topicId, query, optional history)
 *   2. Rewrite query + classify intent using conversation history
 *   3. Hybrid retrieval (vector + FTS + RRF + Cohere rerank)
 *   4. Build Socratic system prompt with CBC context
 *   5. Stream LLM response back to client (+ metadata headers)
 */

import type { Request, Response, NextFunction } from 'express';
import { streamText } from 'ai';
import { z } from 'zod';
import { rewriteQuery } from './queryRewriter.ts';
import { retrieveContext } from './retriever.ts';
import { buildSystemPrompt } from './promptBuilder.ts';
import { chatModel } from './models.ts';
import {
  createConversation,
  getConversation,
  getMessages,
  saveExchange,
} from '../conversation/conversation.service.ts';
import db from '../../db/client.ts';
import { curriculumSubjects, curriculumTopics } from '../../db/schema.ts';
import { and, eq } from 'drizzle-orm';
import { AppError } from '../../lib/AppError.ts';
import { sendValidationError } from '../../lib/validation-error.ts';
import { getAuth } from '../../middleware/requireAuth.ts';

const MessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().min(1).max(4000),
});

const ContextModeSchema = z.enum(['general', 'subject', 'topic']);

/**
 * Ask endpoint payload.
 *
 * Taxonomy (UUID-based):
 *   - subjectId, topicId: Admin-controlled, required for filtering
 */
const AskBodySchema = z.object({
  query: z.string().min(1).max(2000),
  grade: z.coerce.number().int().min(4).max(10),
  contextMode: ContextModeSchema.optional().default('topic'),
  subjectId: z.string().uuid().optional(),
  topicId: z.string().uuid().optional(),
  history: z.array(MessageSchema).max(10).optional().default([]),
  conversationId: z.string().uuid().optional(),
});

function ensureScopeRequirements(
  contextMode: 'general' | 'subject' | 'topic',
  subjectId?: string,
  topicId?: string,
) {
  if ((contextMode === 'subject' || contextMode === 'topic') && !subjectId) {
    throw AppError.badRequest('subjectId is required for subject/topic context modes.');
  }

  if (contextMode === 'topic' && !topicId) {
    throw AppError.badRequest('topicId is required for topic context mode.');
  }
}

async function resolveSubjectName(subjectId?: string): Promise<string> {
  if (!subjectId) return 'All Subjects';

  const subjectRow = await db.query.curriculumSubjects.findFirst({
    where: eq(curriculumSubjects.id, subjectId),
    columns: { name: true },
  });
  if (!subjectRow) {
    throw AppError.badRequest('Invalid subject selected.');
  }
  return subjectRow.name;
}

async function resolveConversationHistory(
  userId: string,
  conversationId?: string,
  fallbackHistory: Array<{ role: 'user' | 'assistant'; content: string }> = [],
): Promise<Array<{ role: 'user' | 'assistant'; content: string }>> {
  if (!conversationId) {
    return fallbackHistory.slice(-10);
  }

  const persisted = await getMessages(userId, conversationId);
  return persisted.slice(-10).map((msg) => ({ role: msg.role, content: msg.content }));
}

async function persistExchangeWithRetry(input: {
  userId: string;
  conversationId: string;
  query: string;
  fullText: string;
  meta: {
    intent: string;
    intentConfidence?: number;
    chunks: number;
    latencyMs: number;
    wideningLevel?: 'exact_topic' | 'subject_grade' | 'grade_all_subjects' | 'none';
    contextMode?: 'general' | 'subject' | 'topic';
    firstExchange?: boolean;
  };
  idempotencyKey?: string;
}) {
  const maxAttempts = 2;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      await saveExchange(
        input.userId,
        input.conversationId,
        input.query,
        input.fullText,
        input.meta,
        input.idempotencyKey ? { idempotencyKey: input.idempotencyKey } : undefined,
      );
      return;
    } catch (err) {
      if (attempt === maxAttempts) {
        console.error('[rag/ask] failed to persist conversation:', {
          conversationId: input.conversationId,
          attempt,
          error: err,
        });
        return;
      }

      await new Promise((resolve) => setTimeout(resolve, 75));
    }
  }
}

export async function ask(req: Request, res: Response, next: NextFunction) {
  try {
    const t0 = Date.now();
    const { userId } = getAuth(req);

    const parsed = AskBodySchema.safeParse(req.body);
    if (!parsed.success) {
      sendValidationError(res, parsed.error, 'Invalid input');
      return;
    }

    const { query, grade, topicId, history } = parsed.data;
    const contextMode = parsed.data.contextMode;
    const subjectId = parsed.data.subjectId;
    let conversationIdToUse: string | undefined = parsed.data.conversationId;

    ensureScopeRequirements(contextMode, subjectId, topicId);

    if (contextMode === 'topic' && topicId && subjectId) {
      const [topicRow] = await db
        .select({ id: curriculumTopics.id })
        .from(curriculumTopics)
        .where(and(eq(curriculumTopics.id, topicId), eq(curriculumTopics.subjectId, subjectId)))
        .limit(1);

      if (!topicRow) {
        throw AppError.badRequest('Topic does not belong to the selected subject.');
      }
    }

    // If client provides a conversation id, enforce ownership up-front.
    if (conversationIdToUse) {
      await getConversation(userId, conversationIdToUse);
    }

    // If client does not provide one, create a durable conversation so history persists.
    if (!conversationIdToUse && subjectId) {
      const created = await createConversation({
        userId,
        mode: 'deep_dive',
        subjectId,
        ...(topicId ? { topicId } : {}),
        grade,
      });
      conversationIdToUse = created.id;
      res.setHeader('X-Graspd-Conversation-Id', conversationIdToUse);
      res.setHeader('X-Graspd-Conversation-Id', conversationIdToUse);
    }

    const subject = await resolveSubjectName(subjectId);
    const conversationHistory = await resolveConversationHistory(
      userId,
      conversationIdToUse,
      history,
    );
    const isFirstExchange = conversationHistory.length === 0;

    // 1. Rewrite query + classify intent
    const { rewrittenQuery, intent, intentConfidence, bucketWeights } = await rewriteQuery(
      query,
      conversationHistory,
      grade,
      subject,
    );

    // 2. Hybrid retrieval (always with reranking for production quality)
    const retrievalInput: Parameters<typeof retrieveContext>[0] = {
      query: rewrittenQuery,
      grade,
      bucketWeights,
      totalLimit: 8,
      enableRerank: true,
    };
    if (contextMode !== 'general' && subjectId) {
      retrievalInput.subjectId = subjectId;
    }
    if (contextMode === 'topic' && topicId) {
      retrievalInput.topicId = topicId;
    }

    const retrieval = await retrieveContext(retrievalInput);
    const { chunks, wideningLevel } = retrieval;

    // 3. Build Socratic system prompt
    const systemPrompt = buildSystemPrompt({
      student: { grade, subject, anonymousId: 'learner' },
      intent,
      retrievedChunks: chunks,
    });

    // Expose RAG metadata as response headers (useful for frontend & debugging)
    res.setHeader('X-Graspd-Intent', intent);
    res.setHeader('X-Graspd-Chunks', chunks.length);
    res.setHeader('X-Graspd-Widening-Level', wideningLevel);
    res.setHeader('X-Graspd-Context-Mode', contextMode);
    res.setHeader('X-Graspd-Intent-Confidence', intentConfidence.toFixed(2));
    res.setHeader('X-Graspd-Rewritten', rewrittenQuery.slice(0, 200));
    res.setHeader('X-Graspd-Latency-Retrieval', `${Date.now() - t0}ms`);

    // 4. Stream response
    const result = streamText({
      model: chatModel,
      system: systemPrompt,
      messages: [...conversationHistory, { role: 'user', content: query }],
      maxOutputTokens: 2048,
    });

    result.pipeTextStreamToResponse(res);

    // 5. Persist exchange fire-and-forget — never blocks the stream.
    //    Capture to a const so TypeScript narrows inside the async closure.
    const finalConversationId = conversationIdToUse;
    const idempotencyKey = req.get('Idempotency-Key') ?? undefined;
    if (finalConversationId) {
      const latencyMs = Date.now() - t0;
      void (async () => {
        try {
          const fullText = await result.text;
          await persistExchangeWithRetry({
            userId,
            conversationId: finalConversationId,
            query,
            fullText,
            meta: {
              intent,
              intentConfidence,
              chunks: chunks.length,
              latencyMs,
              wideningLevel,
              contextMode,
              firstExchange: isFirstExchange,
            },
            ...(idempotencyKey ? { idempotencyKey } : {}),
          });
        } catch {
          // no-op: persistence helper already logs terminal failures.
        }
      })();
    }
  } catch (err) {
    next(err);
  }
}
