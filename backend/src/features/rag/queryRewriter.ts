import { generateText } from 'ai';
import { chatModel } from './models.ts';
import { QUERY_REWRITER_V2_SYSTEM_PROMPT } from '../../prompts/rag/query-rewriter.ts';

export type InteractionIntent = 'tutoring' | 'exam_practice' | 'explanation' | 'check_work';
export interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface QueryRewriteResult {
  rewrittenQuery: string;
  intent: InteractionIntent;
  intentConfidence: number;
  bucketWeights: Record<string, number>;
}

const BUCKET_WEIGHTS: Record<InteractionIntent, Record<string, number>> = {
  tutoring: {
    notes: 4,
    knec_exam: 3,
    curriculum_design: 2,
    knec_scoring_guide: 2,
    scheme_of_work: 1,
    lesson_plan: 1,
  },
  exam_practice: {
    knec_exam: 5,
    knec_scoring_guide: 3,
    notes: 2,
    curriculum_design: 1,
    scheme_of_work: 1,
    lesson_plan: 0,
  },
  explanation: {
    notes: 5,
    curriculum_design: 3,
    knec_exam: 1,
    knec_scoring_guide: 1,
    scheme_of_work: 1,
    lesson_plan: 1,
  },
  check_work: {
    knec_scoring_guide: 4,
    notes: 3,
    knec_exam: 2,
    curriculum_design: 1,
    scheme_of_work: 1,
    lesson_plan: 1,
  },
};

const VALID_INTENTS = new Set<InteractionIntent>([
  'tutoring',
  'exam_practice',
  'explanation',
  'check_work',
]);

function clampConfidence(value: unknown): number {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return 0.5;
  }
  if (value < 0) return 0;
  if (value > 1) return 1;
  return Math.round(value * 100) / 100;
}

function sanitizeRewrittenQuery(value: unknown, fallback: string): string {
  if (typeof value !== 'string') {
    return fallback;
  }

  const normalized = value.replace(/\s+/g, ' ').trim();
  if (!normalized) {
    return fallback;
  }

  const words = normalized.split(' ');
  return words.length > 35 ? words.slice(0, 35).join(' ') : normalized;
}

export async function rewriteQuery(
  currentMessage: string,
  conversationHistory: ConversationMessage[],
  studentGrade: number,
  studentSubject: string,
): Promise<QueryRewriteResult> {
  if (conversationHistory.length === 0) {
    return {
      rewrittenQuery: currentMessage,
      intent: 'tutoring',
      intentConfidence: 0.5,
      bucketWeights: BUCKET_WEIGHTS.tutoring,
    };
  }

  const recentHistory = conversationHistory.slice(-5);

  const historyBlock = recentHistory
    .map((m) => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${m.content}`)
    .join('\n');

  const userPrompt = `Grade: ${studentGrade}
Subject: ${studentSubject}

Conversation history:
${historyBlock}

Latest student message:
${currentMessage}`;

  const { text } = await generateText({
    model: chatModel,
    system: QUERY_REWRITER_V2_SYSTEM_PROMPT,
    prompt: userPrompt,
  });

  try {
    const cleaned = text
      .replace(/```json?\n?/g, '')
      .replace(/```/g, '')
      .trim();
    const parsed = JSON.parse(cleaned) as {
      rewrittenQuery?: unknown;
      intent?: unknown;
      intentConfidence?: unknown;
    };
    const intent = VALID_INTENTS.has(parsed.intent as InteractionIntent)
      ? (parsed.intent as InteractionIntent)
      : 'tutoring';
    const intentConfidence = clampConfidence(parsed.intentConfidence);
    const rewrittenQuery = sanitizeRewrittenQuery(parsed.rewrittenQuery, currentMessage);

    return {
      rewrittenQuery,
      intent,
      intentConfidence,
      bucketWeights: BUCKET_WEIGHTS[intent],
    };
  } catch {
    return {
      rewrittenQuery: currentMessage,
      intent: 'tutoring' as const,
      intentConfidence: 0.5,
      bucketWeights: BUCKET_WEIGHTS.tutoring,
    };
  }
}
