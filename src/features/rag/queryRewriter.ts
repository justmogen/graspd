/**
 * queryRewriter.ts — Query rewriting + intent classification in one LLM call.
 * Rewrites the student's message into a standalone search query and classifies
 * intent so downstream retrieval can adjust per-bucket top-K weights.
 */

import { generateText, Output } from 'ai';
import { z } from 'zod';
import { textModel } from './models.js';

// ─── Public types ─────────────────────────────────────────────────────────────

export type InteractionIntent = 'tutoring' | 'exam_practice' | 'explanation' | 'check_work';

export interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface QueryRewriteResult {
  /** The standalone rewritten query for retrieval. */
  rewrittenQuery: string;
  /** Classified student intent. */
  intent: InteractionIntent;
  /** Dynamic per-bucket top-K limits based on intent. */
  bucketWeights: Record<string, number>;
}

// ─── Bucket weight presets (mapped in code, not by the LLM) ───────────────────

const BUCKET_WEIGHTS: Record<InteractionIntent, Record<string, number>> = {
  tutoring:      { notes: 4, knec_exam: 3, curriculum_design: 2, knec_scoring_guide: 2, scheme_of_work: 1, lesson_plan: 1 },
  exam_practice: { knec_exam: 5, knec_scoring_guide: 3, notes: 2, curriculum_design: 1, scheme_of_work: 1, lesson_plan: 0 },
  explanation:   { notes: 5, curriculum_design: 3, knec_exam: 1, knec_scoring_guide: 1, scheme_of_work: 1, lesson_plan: 1 },
  check_work:    { knec_scoring_guide: 4, notes: 3, knec_exam: 2, curriculum_design: 1, scheme_of_work: 1, lesson_plan: 1 },
};

// ─── Zod schema for structured LLM output ─────────────────────────────────────

const rewriteSchema = z.object({
  rewrittenQuery: z.string().describe('A standalone search query with full topic context.'),
  intent: z.enum(['tutoring', 'exam_practice', 'explanation', 'check_work'])
    .describe('The classified intent behind the student query.'),
});

// ─── System prompt ────────────────────────────────────────────────────────────

const SYSTEM_PROMPT = `You are a query-rewriting engine for a Kenyan CBC tutoring platform.
You receive the student's latest message along with recent conversation history,
their grade level, and their subject.

Your job (output as JSON):

1. **rewrittenQuery** — Rewrite the student's latest message into a single
   standalone search query that resolves all pronouns and includes the full
   topic context from the conversation. Keep it concise (under 40 words).

2. **intent** — Classify the student's intent as one of:
   - "tutoring"      — studying / learning a concept
   - "exam_practice" — wants practice questions or a quiz
   - "explanation"   — asked "what is X?" or "explain Y"
   - "check_work"    — submitted an answer and wants feedback

Be precise. Output ONLY the JSON object.`;

// ─── Main export ──────────────────────────────────────────────────────────────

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

  const { output } = await generateText({
    model: textModel,
    system: SYSTEM_PROMPT,
    prompt: userPrompt,
    output: Output.object({ schema: rewriteSchema }),
  });

  if (!output) {
    // Fallback if structured output fails — treat as tutoring intent
    console.warn('[queryRewriter] Structured output returned null, using fallback');
    return {
      rewrittenQuery: currentMessage,
      intent: 'tutoring' as const,
      bucketWeights: BUCKET_WEIGHTS.tutoring,
    };
  }

  return {
    rewrittenQuery: output.rewrittenQuery,
    intent: output.intent,
    bucketWeights: BUCKET_WEIGHTS[output.intent],
  };
}
