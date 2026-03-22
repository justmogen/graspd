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
import { saveExchange } from '../conversation/conversation.service.ts';
import db from '../../db/client.ts';
import { curriculumSubjects, curriculumTopics } from '../../db/schema.ts';
import { and, eq } from 'drizzle-orm';
import { AppError } from '../../lib/AppError.ts';
import { sendValidationError } from '../../lib/validation-error.ts';

const MessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().min(1).max(4000),
});

/**
 * Ask endpoint payload.
 *
 * Taxonomy (UUID-based):
 *   - subjectId, topicId: Admin-controlled, required for filtering
 */
const AskBodySchema = z.object({
  query: z.string().min(1).max(2000),
  grade: z.coerce.number().int().min(4).max(10),
  subjectId: z.string().uuid(),
  topicId: z.string().uuid().optional(),
  history: z.array(MessageSchema).max(10).optional().default([]),
  sessionId: z.string().uuid().optional(),
});

export async function ask(req: Request, res: Response, next: NextFunction) {
  try {
    const t0 = Date.now();

    const parsed = AskBodySchema.safeParse(req.body);
    if (!parsed.success) {
      sendValidationError(res, parsed.error, 'Invalid input');
      return;
    }

    const { query, grade, subjectId, topicId, history } = parsed.data;

    if (topicId) {
      const [topicRow] = await db
        .select({ id: curriculumTopics.id })
        .from(curriculumTopics)
        .where(and(eq(curriculumTopics.id, topicId), eq(curriculumTopics.subjectId, subjectId)))
        .limit(1);

      if (!topicRow) {
        throw AppError.badRequest('Topic does not belong to the selected subject.');
      }
    }

    const subjectRow = await db.query.curriculumSubjects.findFirst({
      where: eq(curriculumSubjects.id, subjectId),
      columns: { name: true },
    });
    if (!subjectRow) {
      throw AppError.badRequest('Invalid subject selected.');
    }
    const subject = subjectRow.name;

    // sessionId is provided by the frontend after selectTopic creates/finds a session.
    // If missing (e.g. unauthenticated), conversation is not persisted.
    const sessionIdToUse: string | undefined = parsed.data.sessionId;

    // 1. Rewrite query + classify intent
    const { rewrittenQuery, intent, bucketWeights } = await rewriteQuery(
      query,
      history,
      grade,
      subject,
    );

    // 2. Hybrid retrieval (always with reranking for production quality)
    const retrieval = await retrieveContext({
      query: rewrittenQuery,
      grade,
      subjectId,
      ...(topicId ? { topicId } : {}),
      bucketWeights,
      totalLimit: 8,
      enableRerank: true,
    });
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
    res.setHeader('X-Graspd-Rewritten', rewrittenQuery.slice(0, 200));
    res.setHeader('X-Graspd-Latency-Retrieval', `${Date.now() - t0}ms`);

    // 4. Stream response
    const result = streamText({
      model: chatModel,
      system: systemPrompt,
      messages: [...history, { role: 'user', content: query }],
      maxOutputTokens: 2048,
    });

    result.pipeTextStreamToResponse(res);

    // 5. Persist exchange fire-and-forget — never blocks the stream.
    //    Capture to a const so TypeScript narrows inside the async closure.
    const finalSessionId = sessionIdToUse;
    const idempotencyKey = req.get('Idempotency-Key') ?? undefined;
    if (finalSessionId) {
      const latencyMs = Date.now() - t0;
      void (async () => {
        try {
          const fullText = await result.text;
          await saveExchange(finalSessionId, query, fullText, {
            intent,
            chunks: chunks.length,
            latencyMs,
            wideningLevel,
          },
          idempotencyKey ? { idempotencyKey } : undefined);
        } catch (err) {
          console.error('[rag/ask] failed to persist conversation:', err);
        }
      })();
    }
  } catch (err) {
    next(err);
  }
}
