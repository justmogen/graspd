/**
 * rag.controller.ts — Streaming Socratic tutoring endpoint.
 *
 * Pipeline per request:
 *   1. Validate input (grade, subject, query, optional history)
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
import { fetchStrandContext } from './strand-context.controller.ts';
import { chatModel } from './models.ts';
import { saveExchange } from '../conversation/conversation.service.ts';
import { createSession } from '../session/session.service.ts';

const MessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().min(1).max(4000),
});

const AskBodySchema = z.object({
  query: z.string().min(1).max(2000),
  grade: z.coerce.number().int().min(4).max(10),
  subject: z.enum([
    'mathematics',
    'english',
    'kiswahili',
    'integrated_science',
    'social_studies',
    'agriculture_and_nutrition',
    'creative_arts_and_sports',
    'pre_technical_studies',
    'cre',
    'ire',
    'hre',
    'general',
  ]),
  history: z.array(MessageSchema).max(10).optional().default([]),
  sessionId: z.string().uuid().optional(),
  // The active strand label (e.g. "Numbers & Algebra") — used to fetch
  // strand-level curriculum design metadata (competencies, values, PCI, rubric)
  // and inject it into the system prompt so the AI knows the CBC intent.
  strandLabel: z.string().min(1).max(300).optional(),
});

export async function ask(req: Request, res: Response, next: NextFunction) {
  try {
    const t0 = Date.now();

    const parsed = AskBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten().fieldErrors });
      return;
    }

    const { query, grade, subject, history } = parsed.data;
    const { strandLabel } = parsed.data;

    // If the client didn't provide a sessionId but the request carries a
    // verified userId (set by requireAuth middleware when the route uses it,
    // or by a soft-auth approach), create a session automatically so that
    // every authenticated conversation is persisted without the user needing
    // to go through the configurator first.
    //
    // NOTE: req.auth is optional — /rag/ask does not require auth so
    //   unauthenticated requests simply skip session creation.
    let sessionIdToUse: string | undefined = parsed.data.sessionId;
    if (!sessionIdToUse && req.auth?.userId) {
      try {
        const created = await createSession(req.auth.userId, {
          mode: 'quickfire',
          subject,
        });
        sessionIdToUse = created.id;
        res.setHeader('X-Graspd-Session-Id', sessionIdToUse);
      } catch (err) {
        console.error('[rag/ask] lazy session creation failed:', err);
      }
    }

    // 1. Rewrite query + classify intent AND fetch strand context in parallel
    const [{ rewrittenQuery, intent, bucketWeights }, strandContext] = await Promise.all([
      rewriteQuery(query, history, grade, subject),
      strandLabel
        ? fetchStrandContext(grade, subject, strandLabel).catch(() => [])
        : Promise.resolve([]),
    ]);

    // 2. Hybrid retrieval (always with reranking for production quality)
    const chunks = await retrieveContext({
      query: rewrittenQuery,
      grade,
      subject,
      bucketWeights,
      totalLimit: 8,
      enableRerank: true,
    });

    // 3. Build Socratic system prompt
    const systemPrompt = buildSystemPrompt({
      student: { grade, subject, anonymousId: 'learner' },
      intent,
      retrievedChunks: chunks,
      strandContext,
    });

    // Expose RAG metadata as response headers (useful for frontend & debugging)
    res.setHeader('X-Graspd-Intent', intent);
    res.setHeader('X-Graspd-Chunks', chunks.length);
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
    if (finalSessionId) {
      const latencyMs = Date.now() - t0;
      void (async () => {
        try {
          const fullText = await result.text;
          void saveExchange(finalSessionId, query, fullText, {
            intent,
            chunks: chunks.length,
            latencyMs,
          });
        } catch (err) {
          console.error('[rag/ask] failed to persist conversation:', err);
        }
      })();
    }
  } catch (err) {
    next(err);
  }
}
