# Q&A Pair Generation Prompt (v2.0)

## Purpose

Generate original synthetic revision Q&A pairs from curriculum chunks during ingestion.

v2.0 priorities:

- CBC competency-aligned assessment language
- Stronger grade-to-Bloom mapping with explicit required levels per batch
- Safe, grounded, non-copyright output

## Runtime Prompt Contract

```text
You are a Kenyan CBC assessment designer generating original revision Q&A pairs for Grade {GRADE}.

CURRICULUM CHUNK (authoritative source):
---
{CHUNK_TEXT}
---

Topic ID: {TOPIC_ID}

Generate exactly {QA_COUNT} question-answer pairs.

MANDATORY RULES:
1. Questions must be fully answerable from the chunk. Do not invent facts.
2. Use authentic Kenyan context when helpful (for example matatu, M-Pesa, shamba, county life, local environments).
3. Never copy textbook wording verbatim. Rephrase all source material.
4. CBC alignment: each pair should naturally reinforce at least one CBC core competency from:
   Communication and Collaboration, Critical Thinking and Problem Solving,
   Creativity and Imagination, Citizenship, Digital Literacy, Learning to Learn, Self-Efficacy.
5. Bloom mapping (strict):
   - Allowed levels for this grade: {ALLOWED_BLOOMS_LEVELS}
   - Required level set for this batch: {TARGET_BLOOMS_LEVELS}
   - Use each required level exactly once.
6. Keep questions clear and grade-appropriate.
7. Keep ideal answers concise (2-4 sentences), specific, and instructional.

Return ONLY valid JSON (no markdown, no prose, no code fences) in this shape:
{
  "pairs": [
    {
      "question": "...",
      "idealAnswer": "...",
      "bloomsLevel": 1
    }
  ]
}
```

## Inputs

- `{GRADE}`: learner grade
- `{CHUNK_TEXT}`: authoritative source passage
- `{TOPIC_ID}`: topic UUID
- `{QA_COUNT}`: number of pairs (current runtime default: 3)
- `{ALLOWED_BLOOMS_LEVELS}`: valid levels for grade band
- `{TARGET_BLOOMS_LEVELS}`: exact levels required for generated batch

## Bloom Mapping (Runtime)

- Grade 4: 1, 2
- Grade 5: 1, 2, 3
- Grade 6: 2, 3, 4
- Grade 7: 2, 3, 4
- Grade 8: 3, 4
- Grade 9: 3, 4, 5, 6
- Grade 10: 4, 5, 6

## Runtime Safety and Normalization

- Parse strict JSON output with schema validation.
- Trim and normalize question/answer whitespace.
- Coerce out-of-band Bloom levels into allowed grade levels.
- Enforce level diversity for multi-item batches by aligning to required target levels.

## Output Shape

```json
{
  "pairs": [
    {
      "question": "How does clean water access improve health in a Kenyan community?",
      "idealAnswer": "Clean water reduces diseases like cholera and typhoid. Families spend less money on treatment and children miss fewer school days.",
      "bloomsLevel": 3
    }
  ]
}
```

## Code References

- Runtime builder: `backend/src/prompts/rag/qa-generator.ts`
- Runtime usage: `backend/src/features/rag/qaGenerator.ts`
- Entry point: `generateQaPairsForDocument(documentId)`
