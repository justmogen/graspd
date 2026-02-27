/**
 * rag.controller.ts — Streaming Socratic tutoring endpoint.
 *
 * Pipeline per request:
 *   1. Validate input (grade, subject, query, optional history)
 *   2. Rewrite query + classify intent using conversation history
 *   3. Hybrid retrieval (vector + FTS + RRF + Cohere rerank)
 *   4. Build Socratic system prompt with CBC context
 *   5. Stream LLM response back to client
 */

import type { Request, Response, NextFunction } from 'express';
import { streamText } from 'ai';
import { z } from 'zod';
import { rewriteQuery } from './queryRewriter.js';
import { retrieveContext } from './retriever.js';
import { buildSystemPrompt } from './promptBuilder.js';
import { chatModel } from './models.js';

// ─── Validation ───────────────────────────────────────────────────────────────

const MessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().min(1).max(4000),
});

const AskBodySchema = z.object({
  query:   z.string().min(1).max(2000),
  grade:   z.coerce.number().int().min(4).max(10),
  subject: z.enum([
    'mathematics', 'english', 'kiswahili', 'integrated_science',
    'social_studies', 'agriculture_and_nutrition', 'creative_arts_and_sports',
    'pre_technical_studies', 'cre', 'ire', 'hre', 'general',
  ]),
  /** Last 5 messages for multi-turn context. Optional. */
  history: z.array(MessageSchema).max(10).optional().default([]),
  /** Skip re-ranking for faster dev/test cycles. Default: false */
  skipRerank: z.boolean().optional().default(false),
});

// ─── Controller ───────────────────────────────────────────────────────────────

export async function ask(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = AskBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten().fieldErrors });
      return;
    }

    const { query, grade, subject, history, skipRerank } = parsed.data;

    // 1. Rewrite query + classify intent (fast-path on first message)
    const { rewrittenQuery, intent, bucketWeights } = await rewriteQuery(
      query,
      history,
      grade,
      subject,
    );

    // 2. Hybrid retrieval
    const chunks = await retrieveContext({
      query:         rewrittenQuery,
      grade,
      subject,
      bucketWeights,
      totalLimit:    8,
      enableRerank:  !skipRerank,
    });

    // 3. Build Socratic system prompt
    const systemPrompt = buildSystemPrompt({
      student: { grade, subject, anonymousId: 'learner' },
      intent,
      retrievedChunks: chunks,
    });

    // 4. Stream response — forward to client as Server-Sent Events
    const result = streamText({
      model:    chatModel,
      system:   systemPrompt,
      messages: [
        ...history,
        { role: 'user', content: query },
      ],
      maxOutputTokens: 1024,
    });

    // Pipe text stream directly to HTTP response
    result.pipeTextStreamToResponse(res);
  } catch (err) {
    next(err);
  }
}
