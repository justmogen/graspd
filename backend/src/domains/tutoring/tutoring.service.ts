import { streamText } from 'ai';
import { chatModel } from '../../platform/index.ts';
import { rewriteQuery, retrieveContext, buildSystemPrompt } from '../../platform/retrieval/index.ts';
import { createConversation, getConversation } from '../conversation/conversation.service.ts';
import { AppError } from '../../lib/AppError.ts';
import {
  type ContextMode,
  type HistoryMessage,
  ensureScopeRequirements,
  ensureTopicBelongsToSubject,
  resolveSubjectName,
  resolveConversationHistory,
  persistExchangeWithRetry,
} from './tutoring.helpers.ts';

export interface AskTutoringInput {
  userId: string;
  query: string;
  grade: number;
  mode: 'deep_dive' | 'quickfire';
  contextMode: ContextMode;
  subjectId?: string;
  topicId?: string;
  history: HistoryMessage[];
  conversationId?: string;
  idempotencyKey?: string;
  abortSignal?: AbortSignal;
}

export interface AskTutoringOutput {
  stream: ReturnType<typeof streamText>;
  headers: Record<string, string>;
  conversationId?: string;
}

export function buildConversationCreateInput(input: {
  userId: string;
  mode: 'deep_dive' | 'quickfire';
  subjectId: string;
  topicId?: string;
  grade: number;
}) {
  return {
    userId: input.userId,
    mode: input.mode,
    subjectId: input.subjectId,
    ...(input.topicId ? { topicId: input.topicId } : {}),
    grade: input.grade,
  };
}

export async function askTutoring(input: AskTutoringInput): Promise<AskTutoringOutput> {
  const t0 = Date.now();

  const assertNotCancelled = () => {
    if (!input.abortSignal?.aborted) return;
    throw new AppError(503, 'INTERNAL_ERROR', 'Request was cancelled before completion.');
  };

  assertNotCancelled();

  ensureScopeRequirements(input.contextMode, input.subjectId, input.topicId);

  if (input.contextMode === 'topic' && input.topicId && input.subjectId) {
    await ensureTopicBelongsToSubject(input.subjectId, input.topicId);
  }

  assertNotCancelled();

  let conversationIdToUse = input.conversationId;

  if (conversationIdToUse) {
    await getConversation(input.userId, conversationIdToUse);
  }

  assertNotCancelled();

  if (!conversationIdToUse && input.subjectId) {
    const createInput = buildConversationCreateInput({
      userId: input.userId,
      mode: input.mode,
      subjectId: input.subjectId,
      ...(input.topicId ? { topicId: input.topicId } : {}),
      grade: input.grade,
    });
    const created = await createConversation(createInput);
    conversationIdToUse = created.id;
  }

  assertNotCancelled();

  const subject = await resolveSubjectName(input.subjectId);
  const conversationHistory = await resolveConversationHistory(
    input.userId,
    conversationIdToUse,
    input.history,
  );
  const isFirstExchange = conversationHistory.length === 0;

  const { rewrittenQuery, intent, intentConfidence, bucketWeights } = await rewriteQuery(
    input.query,
    conversationHistory,
    input.grade,
    subject,
  );

  assertNotCancelled();

  const retrievalInput: Parameters<typeof retrieveContext>[0] = {
    query: rewrittenQuery,
    grade: input.grade,
    ...(input.abortSignal ? { abortSignal: input.abortSignal } : {}),
    bucketWeights,
    totalLimit: 8,
    enableRerank: true,
  };

  if (input.contextMode !== 'general' && input.subjectId) {
    retrievalInput.subjectId = input.subjectId;
  }
  if (input.contextMode === 'topic' && input.topicId) {
    retrievalInput.topicId = input.topicId;
  }

  const retrieval = await retrieveContext(retrievalInput);
  const { chunks, wideningLevel } = retrieval;

  assertNotCancelled();

  const systemPrompt = buildSystemPrompt({
    student: { grade: input.grade, subject, anonymousId: 'learner' },
    intent,
    retrievedChunks: chunks,
  });

  const stream = streamText({
    model: chatModel,
    system: systemPrompt,
    messages: [...conversationHistory, { role: 'user', content: input.query }],
    maxOutputTokens: 2048,
  });

  if (conversationIdToUse) {
    const finalConversationId = conversationIdToUse;
    const latencyMs = Date.now() - t0;

    void (async () => {
      try {
        if (input.abortSignal?.aborted) return;
        const fullText = await stream.text;
        if (input.abortSignal?.aborted) return;
        await persistExchangeWithRetry({
          userId: input.userId,
          conversationId: finalConversationId,
          query: input.query,
          fullText,
          meta: {
            intent,
            intentConfidence,
            chunks: chunks.length,
            latencyMs,
            wideningLevel,
            contextMode: input.contextMode,
            firstExchange: isFirstExchange,
          },
          ...(input.idempotencyKey ? { idempotencyKey: input.idempotencyKey } : {}),
        });
      } catch {
        // no-op: persistence helper already logs terminal failures.
      }
    })();
  }

  return {
    stream,
    ...(conversationIdToUse ? { conversationId: conversationIdToUse } : {}),
    headers: {
      'X-Graspd-Intent': intent,
      'X-Graspd-Chunks': String(chunks.length),
      'X-Graspd-Widening-Level': wideningLevel,
      'X-Graspd-Context-Mode': input.contextMode,
      'X-Graspd-Intent-Confidence': intentConfidence.toFixed(2),
      'X-Graspd-Rewritten': rewrittenQuery.slice(0, 200),
      'X-Graspd-Latency-Retrieval': `${Date.now() - t0}ms`,
    },
  };
}
