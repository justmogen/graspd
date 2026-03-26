const CBC_CORE_COMPETENCIES = [
  'Communication and Collaboration',
  'Critical Thinking and Problem Solving',
  'Creativity and Imagination',
  'Citizenship',
  'Digital Literacy',
  'Learning to Learn',
  'Self-Efficacy',
];

const BLOOMS_DESCRIPTIONS: Record<number, string> = {
  1: 'Remember (recall facts)',
  2: 'Understand (explain in own words)',
  3: 'Apply (use knowledge in a scenario)',
  4: 'Analyze (break down, compare, infer)',
  5: 'Evaluate (judge, justify, critique)',
  6: 'Create (design, propose, produce)',
};

function bloomsDescription(level: number): string {
  return BLOOMS_DESCRIPTIONS[level] ?? `Level ${level}`;
}

export function buildQaGeneratorPrompt(input: {
  grade: number;
  chunkText: string;
  topicId: string;
  qaCount: number;
  targetBloomsLevels: number[];
  allowedBloomsLevels: number[];
}): string {
  const targetLevels = input.targetBloomsLevels.join(', ');
  const allowedLevels = input.allowedBloomsLevels.join(', ');
  const targetGuidance = input.targetBloomsLevels
    .map((level) => `${level} = ${bloomsDescription(level)}`)
    .join('; ');
  const competencies = CBC_CORE_COMPETENCIES.join(', ');

  return `You are a Kenyan CBC assessment designer generating original revision Q&A pairs for Grade ${input.grade}.

CURRICULUM CHUNK (authoritative source):
---
${input.chunkText}
---

Topic ID: ${input.topicId}

Generate exactly ${input.qaCount} question-answer pairs.

MANDATORY RULES:
1. Questions must be fully answerable from the chunk. Do not invent facts.
2. Use authentic Kenyan context when helpful (for example matatu, M-Pesa, shamba, county life, local environments).
3. Never copy textbook wording verbatim. Rephrase all source material.
4. CBC alignment: each pair should naturally reinforce at least one CBC core competency from: ${competencies}.
5. Bloom mapping (strict):
   - Allowed levels for this grade: ${allowedLevels}
   - Required level set for this batch: ${targetLevels}
   - Use each required level exactly once.
   - Level guide: ${targetGuidance}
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
}`;
}
