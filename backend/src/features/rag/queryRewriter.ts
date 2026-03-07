/**
 * queryRewriter.ts — Query rewriting + intent classification in one LLM call.
 * Rewrites the student's message into a standalone search query and classifies
 * intent so downstream retrieval can adjust per-bucket top-K weights.
 */

import { generateText } from 'ai';
import { chatModel } from './models.ts';

export type InteractionIntent = 'tutoring' | 'exam_practice' | 'explanation' | 'check_work';
export interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
}
export interface QueryRewriteResult {
  //  The standalone rewritten query for retrieval.
  rewrittenQuery: string;
  intent: InteractionIntent;
  // Dynamic per-bucket top-K limits based on intent.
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

const SYSTEM_PROMPT = `You are a query-rewriting engine for a Kenyan CBC tutoring platform.
You receive the student's latest message along with recent conversation history,
their grade level, and their subject.

Your job — output ONLY a raw JSON object with these two fields:

1. "rewrittenQuery" — Rewrite the student's latest message into a single
   standalone search query that resolves all pronouns and includes the full
   topic context from the conversation. Keep it concise (under 40 words).

2. "intent" — Classify the student's intent as one of:
   "tutoring", "exam_practice", "explanation", "check_work"

Output ONLY the JSON object. No markdown, no code fences, no explanation.`;

/** Rewrites a student query into a standalone retrieval query, classifies intent, and returns bucket weights. */
export async function rewriteQuery(
  currentMessage: string,
  conversationHistory: ConversationMessage[],
  studentGrade: number,
  studentSubject: string,
): Promise<QueryRewriteResult> {
  // Fast path — no history means no rewriting is needed.
  if (conversationHistory.length === 0) {
    return {
      rewrittenQuery: currentMessage,
      intent: 'tutoring',
      bucketWeights: BUCKET_WEIGHTS.tutoring,
    };
  }

  // Keep only the last 5 messages to control prompt size.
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
    system: SYSTEM_PROMPT,
    prompt: userPrompt,
  });

  // Parse JSON from the plain text response
  try {
    const cleaned = text
      .replace(/```json?\n?/g, '')
      .replace(/```/g, '')
      .trim();
    const parsed = JSON.parse(cleaned) as { rewrittenQuery?: string; intent?: string };
    const intent = VALID_INTENTS.has(parsed.intent as InteractionIntent)
      ? (parsed.intent as InteractionIntent)
      : 'tutoring';
    return {
      rewrittenQuery: parsed.rewrittenQuery || currentMessage,
      intent,
      bucketWeights: BUCKET_WEIGHTS[intent],
    };
  } catch {
    return {
      rewrittenQuery: currentMessage,
      intent: 'tutoring' as const,
      bucketWeights: BUCKET_WEIGHTS.tutoring,
    };
  }
}
