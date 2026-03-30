import { and, eq } from 'drizzle-orm';
import { db } from '../../platform/index.ts';
import { curriculumSubjects } from '../../db/schema.ts';
import { AppError } from '../../lib/AppError.ts';
import { logger } from '../../platform/logging/logger.ts';
import { getMessages, saveExchange } from '../conversation/conversation.service.ts';

export type ContextMode = 'general' | 'subject' | 'topic';

export type HistoryMessage = {
  role: 'user' | 'assistant';
  content: string;
};

export function ensureScopeRequirements(
  contextMode: ContextMode,
  subjectId?: string,
  topicId?: string,
): void {
  if ((contextMode === 'subject' || contextMode === 'topic') && !subjectId) {
    throw AppError.badRequest('subjectId is required for subject/topic context modes.');
  }

  if (contextMode === 'topic' && !topicId) {
    throw AppError.badRequest('topicId is required for topic context mode.');
  }
}

export async function ensureTopicBelongsToSubject(subjectId: string, topicId: string): Promise<void> {
  const topicRow = await db.query.curriculumTopics.findFirst({
    where: (topics) => and(eq(topics.id, topicId), eq(topics.subjectId, subjectId)),
    columns: { id: true },
  });

  if (!topicRow) {
    throw AppError.badRequest('Topic does not belong to the selected subject.');
  }
}

export async function resolveSubjectName(subjectId?: string): Promise<string> {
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

export async function resolveConversationHistory(
  userId: string,
  conversationId?: string,
  fallbackHistory: HistoryMessage[] = [],
): Promise<HistoryMessage[]> {
  if (!conversationId) return fallbackHistory.slice(-10);

  const persisted = await getMessages(userId, conversationId);
  return persisted.slice(-10).map((msg) => ({ role: msg.role, content: msg.content }));
}

export async function persistExchangeWithRetry(input: {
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
        logger.error({
          conversationId: input.conversationId,
          attempt,
          err,
        }, '[domains/tutoring] failed to persist conversation');
        return;
      }

      await new Promise((resolve) => setTimeout(resolve, 75));
    }
  }
}
