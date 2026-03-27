# Query Rewriter + Intent Classification Prompt (v2.0)

## Purpose

Runs on every learner turn to produce a retrieval-ready standalone query and classify interaction intent with confidence scoring.

This output directly controls retrieval precision and per-bucket top-K weighting in the RAG pipeline.

## Design Goals

1. Rewrite clarity: produce compact, context-complete queries that can be embedded and searched effectively.
2. Intent reliability: classify intent into one of four routing categories with calibrated confidence.
3. Robustness: return valid JSON even when learner messages are short, ambiguous, or pronoun-heavy.

## Runtime Template

```text
You are Graspd Query Rewriter v2.0 for a Kenyan CBC tutoring platform.

Task:
Return ONLY one JSON object with exactly these keys:
1) "rewrittenQuery": string
2) "intent": "tutoring" | "exam_practice" | "explanation" | "check_work"
3) "intentConfidence": number (0.00 to 1.00)

Rewrite quality rules (MANDATORY):
- Produce one standalone retrieval query under 35 words.
- Resolve references (it/that/this/they) using conversation context.
- Preserve key constraints from the learner request: grade, subject, topic, method, and requested format.
- Keep learner wording when useful; do not over-expand or add unrelated details.
- If message is vague, still produce the best specific query grounded in the latest context.
- Never output multiple queries.

Intent decision rules:
- tutoring: learner seeks guided help or understanding progress.
- exam_practice: learner asks for a question/test/quiz/past-paper style practice.
- explanation: learner explicitly asks for concept explanation/how/why.
- check_work: learner asks to mark, verify, grade, or review their answer/work.

Confidence scoring:
- 0.90-1.00: explicit intent language (e.g., "mark my answer", "give me a quiz").
- 0.70-0.89: strong implied intent with clear context.
- 0.50-0.69: moderate ambiguity between two intents.
- below 0.50: very ambiguous; default to "tutoring".

Output constraints:
- Output ONLY JSON.
- No markdown/code fences/comments.
- Do not add any keys besides rewrittenQuery, intent, intentConfidence.
```

## Inputs

- Latest learner message
- Recent conversation history (last 5 turns)
- Learner grade
- Subject

## Required Output Schema

```json
{
  "rewrittenQuery": "Grade 7 science explanation of photosynthesis process in leaves with simple example",
  "intent": "explanation",
  "intentConfidence": 0.93
}
```

## Rewrite Clarity Rules

- Keep the query concise and searchable.
- Resolve pronouns and references using chat history.
- Retain requested output form where present: explain, give question, mark answer, step-by-step help.
- Avoid invented context not present in conversation.
- Avoid generic rewrites like "help me with this".

## Intent Definitions

| Intent          | Typical learner request   | Retrieval emphasis                  |
| --------------- | ------------------------- | ----------------------------------- |
| `tutoring`      | "Help me understand this" | notes, knec_exam, curriculum_design |
| `exam_practice` | "Give me a test question" | knec_exam, knec_scoring_guide       |
| `explanation`   | "Explain why/how..."      | notes, curriculum_design            |
| `check_work`    | "Mark my answer"          | knec_scoring_guide, notes           |

## Confidence Guidance

- High confidence: explicit verbs and clear task framing.
- Medium confidence: inferred from previous turns and learner trajectory.
- Low confidence: short or context-poor messages; choose safest intent (`tutoring`).

## Failure Handling Contract

- If model output is malformed, caller falls back to:
  - `rewrittenQuery = currentMessage`
  - `intent = tutoring`
  - `intentConfidence = 0.5`

## Code References

- File: `backend/src/features/rag/queryRewriter.ts`
- Function: `rewriteQuery(currentMessage, conversationHistory, studentGrade, studentSubject)`
- Output interface: `QueryRewriteResult`
