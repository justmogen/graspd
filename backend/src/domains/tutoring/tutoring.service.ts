import { streamText } from 'ai';
import { and, eq } from 'drizzle-orm';
import db from '../../platform/db/client.ts';
import { chatModel } from '../../platform/ai/models.ts';
import { rewriteQuery } from '../../platform/retrieval/query-rewriter.ts';
import { retrieveContext } from '../../platform/retrieval/retriever.ts';
import { buildSystemPrompt } from '../../platform/retrieval/prompt-builder.ts';
import {
  createConversation,
  getConversation,
  getMessages,
  saveExchange,
} from '../conversation/conversation.service.ts';
import { curriculumTopics, curriculumSubjects } from '../../db/schema.ts';
import { AppError } from '../../lib/AppError.ts';

type ContextMode = 'general' | 'subject' | 'topic';

type HistoryMessage = {
  role: 'user' | 'assistant';
  content: string;
};

export interface AskTutoringInput {
  userId: string;
  query: string;
  grade: number;
  contextMode: ContextMode;
  subjectId?: string;
  topicId?: string;
  history: HistoryMessage[];
  conversationId?: string;
  idempotencyKey?: string;
}

export interface AskTutoringOutput {
  stream: ReturnType<typeof streamText>;
  headers: Record<string, string>;
  conversationId?: string;
}

function ensureScopeRequirements(contextMode: ContextMode, subjectId?: string, topicId?: string) {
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
  fallbackHistory: HistoryMessage[] = [],
): Promise<HistoryMessage[]> {
  if (!conversationId) return fallbackHistory.slice(-10);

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
    contextMode?: ContextMode;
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
        console.error('[domains/tutoring] failed to persist conversation:', {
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

export async function askTutoring(input: AskTutoringInput): Promise<AskTutoringOutput> {
  const t0 = Date.now();

  ensureScopeRequirements(input.contextMode, input.subjectId, input.topicId);

  if (input.contextMode === 'topic' && input.topicId && input.subjectId) {
    const [topicRow] = await db
      .select({ id: curriculumTopics.id })
      .from(curriculumTopics)
      .where(
        and(
          eq(curriculumTopics.id, input.topicId),
          eq(curriculumTopics.subjectId, input.subjectId),
        ),
      )
      .limit(1);

    if (!topicRow) {
      throw AppError.badRequest('Topic does not belong to the selected subject.');
    }
  }

  let conversationIdToUse = input.conversationId;

  if (conversationIdToUse) {
    await getConversation(input.userId, conversationIdToUse);
  }

  if (!conversationIdToUse && input.subjectId) {
    const created = await createConversation({
      userId: input.userId,
      mode: 'deep_dive',
      subjectId: input.subjectId,
      ...(input.topicId ? { topicId: input.topicId } : {}),
      grade: input.grade,
    });
    conversationIdToUse = created.id;
  }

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

  const retrievalInput: Parameters<typeof retrieveContext>[0] = {
    query: rewrittenQuery,
    grade: input.grade,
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
        const fullText = await stream.text;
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
