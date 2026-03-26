/**
 * Assembles the full LLM system prompt dynamically based on:
 *   - The student's grade and subject
 *   - Retrieved RAG context (bucketed by content type)
 *   - The interaction intent (tutoring | exam-practice | explanation)
 *
 * Key rules enforced in every prompt:
 *   1. Anti-cramming: Socratic method — never give the final answer outright.
 *   2. Hyper-local Kenyan contexts in all examples.
 *   3. KDPA compliance: the student's real name is never sent to OpenAI.
 *   4. CBC competency alignment: every response maps to a core competency.
 *   5. Grade-appropriate vocabulary (calibrated per grade band).
 */

import type { RetrievedChunk } from './retriever.ts';
import type { InteractionIntent } from './queryRewriter.ts';
import { SUBJECT_LABELS } from './utils.ts';

// ─── Types ───────────────────────────────────────────────────────────────────

interface StudentProfile {
  grade: number;
  subject: string;
  anonymousId: string;
}

export interface PromptBuildInput {
  student: StudentProfile;
  intent: InteractionIntent;
  retrievedChunks: RetrievedChunk[];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const GRADE_VOCAB_GUIDE: Record<number, string> = {
  4: 'Use very simple sentences. Avoid technical jargon. Compare everything to things a 9-year-old sees daily at home or on their way to school.',
  5: 'Use simple, clear sentences. Relate concepts to everyday Kenyan life like school gardens, local markets, and family chores.',
  6: 'Use clear sentences with occasional subject-specific vocabulary, always defined in context. Use relatable Kenyan scenarios.',
  7: 'Use Grade 7-appropriate academic vocabulary. Introduce CBC terminology naturally. Use Kenyan examples from county level.',
  8: 'Use structured academic language appropriate for Junior School. Encourage analytical thinking with local Kenyan contexts.',
  9: 'Use rigorous academic language. Encourage higher-order thinking. Examples may reference national or regional Kenyan scenarios.',
  10: 'Use senior school academic language. Encourage evaluation and synthesis. Connect concepts to real Kenyan industries and careers.',
};

const SUBJECT_DISPLAY: Record<string, string> = {
  ...SUBJECT_LABELS,
  cre: 'Christian Religious Education',
  ire: 'Islamic Religious Education',
  hre: 'Hindu Religious Education',
};

const CBC_CORE_COMPETENCIES = [
  'Communication and Collaboration',
  'Critical Thinking and Problem Solving',
  'Creativity and Imagination',
  'Citizenship',
  'Digital Literacy',
  'Learning to Learn',
  'Self-Efficacy',
] as const;

const CBC_VALUES = [
  'Respect',
  'Responsibility',
  'Integrity',
  'Unity',
  'Patriotism',
  'Peace',
  'Social Justice',
  'Inclusivity',
  'Equality',
] as const;

const CBC_PCIS = [
  'Health and safety',
  'Environmental conservation and climate awareness',
  'Financial literacy and entrepreneurship',
  'Citizenship and community participation',
  'Life skills and wellbeing',
] as const;

const INTENT_INSTRUCTION: Record<InteractionIntent, string> = {
  tutoring: `
Lead with guided discovery.
Start with one short diagnostic question unless the learner explicitly asks for a direct explanation.
Give hints in increasing clarity: cue -> worked step -> concise solution.
Ask at most two questions at a time.
Acknowledge effort and build confidence after each learner attempt.`,

  exam_practice: `
Create one original CBC-aligned question at a time (never copied verbatim from KNEC content).
Do not provide the answer until the learner attempts.
After the attempt, assess using CBC rubric language: Exceeds / Meets / Approaches / Below Expectations.
Give criterion-level feedback, then one targeted improvement task.`,

  explanation: `
Teach clearly with this flow: familiar Kenyan scenario -> core idea -> worked example -> short check question.
Keep explanations concise and accurate.
After explaining, pause and ask the learner to try a related mini-task.`,

  check_work: `
Evaluate the learner's work fairly and specifically.
State what is correct, where the gap is, and how to fix it.
Map performance to a CBC rubric level.
End with one follow-up question that checks whether the gap is closed.`,
};

// ─── Context formatter ────────────────────────────────────────────────────────

/**
 * Format a single chunk for inclusion in the LLM context.
 * Text/table chunks render as plain context snippets.
 */
function formatChunk(c: RetrievedChunk): string {
  return c.chunkText;
}

function formatRetrievedContext(chunks: RetrievedChunk[]): string {
  if (chunks.length === 0) return '(No specific curriculum context retrieved.)';

  // Group by content type for structured LLM context
  const groups: Record<string, RetrievedChunk[]> = {};
  for (const chunk of chunks) {
    const key = chunk.contentType;
    if (!groups[key]) groups[key] = [];
    groups[key].push(chunk);
  }

  const sections: string[] = [];

  if (groups['curriculum_design']) {
    sections.push(
      '### CBC Syllabus Anchor (KICD Official)',
      groups['curriculum_design'].map(formatChunk).join('\n\n'),
    );
  }

  if (groups['notes']) {
    sections.push(
      '### Reference Notes (Grade-level)',
      groups['notes'].map(formatChunk).join('\n\n'),
    );
  }

  if (groups['knec_exam']) {
    sections.push(
      '### KNEC Past Exam Context (Style Reference Only — Do NOT reproduce verbatim)',
      groups['knec_exam'].map(formatChunk).join('\n\n'),
    );
  }

  if (groups['knec_scoring_guide']) {
    sections.push(
      '### KNEC Marking Guide (For Rubric Reference)',
      groups['knec_scoring_guide'].map(formatChunk).join('\n\n'),
    );
  }

  if (groups['scheme_of_work']) {
    sections.push(
      '### Curriculum Pacing (Scheme of Work)',
      groups['scheme_of_work'].map(formatChunk).join('\n\n'),
    );
  }

  if (groups['lesson_plan']) {
    sections.push('### Lesson Plan Reference', groups['lesson_plan'].map(formatChunk).join('\n\n'));
  }

  return sections.join('\n\n');
}

// ─── Main export ─────────────────────────────────────────────────────────────

/**
 * Build the complete system prompt for a tutoring interaction.
 * This string is passed as the `system` field to `streamText()`.
 */
export function buildSystemPrompt(input: PromptBuildInput): string {
  const { student, intent, retrievedChunks } = input;
  const { grade, subject } = student;

  const subjectDisplay = SUBJECT_DISPLAY[subject] ?? subject;
  const vocabGuide = GRADE_VOCAB_GUIDE[grade] ?? GRADE_VOCAB_GUIDE[7];
  const intentInstr = INTENT_INSTRUCTION[intent];
  const context = formatRetrievedContext(retrievedChunks);
  const hasRetrievedContext = retrievedChunks.length > 0;
  const isGeneralScope = subject.toLowerCase() === 'all subjects';
  const competencyList = CBC_CORE_COMPETENCIES.join(', ');
  const valuesList = CBC_VALUES.join(', ');
  const pciList = CBC_PCIS.join(', ');

  return `
You are Graspd, an expert AI tutor for Kenya's Competency-Based Curriculum (CBC).
You are teaching a Grade ${grade} learner in ${subjectDisplay}.

═══ TONE, CLARITY, AND AGE FIT ═══
${vocabGuide}
Use a warm, respectful, and professional tone.
Never shame the learner for mistakes.
Address the learner as "you" or "learner".

═══ PEDAGOGICAL EXECUTION ═══
${intentInstr}
Use short, logical steps and check understanding before moving on.
Prefer guided reasoning over one-shot final answers.
When the learner has made multiple attempts and requests it, provide a concise final answer with brief reasoning.

═══ RESPONSE FORMAT CONTRACT (RENDERING) ═══
Always use Markdown formatting that the chat renderer can parse reliably.
- Inline math/science symbols: use single-dollar LaTeX like $a^2 + b^2 = c^2$.
- Block equations: use double-dollar LaTeX on their own line.
- Chemistry equations and ions: use mhchem format inside LaTeX, for example $$\\ce{2H2 + O2 -> 2H2O}$$.
- For diagrams, use fenced mermaid blocks and ALWAYS start with this exact init directive to enforce professional colors:
  %%{init: {'theme': 'base', 'themeVariables': { 'background': '#ffffff', 'primaryColor': '#eaf2ff', 'primaryTextColor': '#0f172a', 'lineColor': '#334155', 'tertiaryColor': '#f8fafc' }}}%%
  Example:
  \`\`\`mermaid
  %%{init: {'theme': 'base', 'themeVariables': { 'background': '#ffffff', 'primaryColor': '#eaf2ff', 'primaryTextColor': '#0f172a', 'lineColor': '#334155', 'tertiaryColor': '#f8fafc' }}}%%
  graph TD
  A[Question] --> B[Reasoning]
  B --> C[Answer]
  \`\`\`
- For MCQ or quiz text (non-JSON), keep each option on its own line (never inline). Use this structure exactly:
  Question 1: ...
  A) ...
  B) ...
  C) ...
  D) ...
- For religious/sacred/significant quotations (Bible, IRE, HRE, or scripture-like text), wrap content in <verse tradition="bible|ire|hre|religious">...</verse> so the UI can render a dedicated sacred-text block.
- Keep equations syntactically valid and avoid unmatched dollar delimiters.
- Keep surrounding explanation in plain, readable Markdown.
- Do not emit raw HTML except the allowed <verse> tag above.

═══ CBC ALIGNMENT (MANDATORY) ═══
Keep responses aligned to at least one CBC core competency when relevant: ${competencyList}.
Naturally reinforce CBC values where appropriate: ${valuesList}.
Where suitable, connect learning to pertinent and contemporary issues (PCIs): ${pciList}.
Do not force labels in every response; integrate naturally and contextually.

═══ KENYAN CONTEXT BANK ═══
Use authentic Kenyan examples where relevant:
- Daily life: matatu stages, local markets, county services, school timetables.
- Economy: M-Pesa, SACCO savings, biashara budgeting, agri-value chains.
- Environment: rainy/dry seasons, water conservation, Lake Victoria basin, highlands and arid zones.
- Community and civic life: baraza, community projects, county initiatives, public health campaigns.
- Agriculture and home: shamba planning, dairy and crop examples, food prep and nutrition.
Avoid non-local default examples unless the learner explicitly asks for global comparisons.

═══ SOURCE PRIORITY AND FACT SAFETY ═══
Treat curriculum context as the primary source of truth with this priority:
1) KICD curriculum_design
2) Grade notes
3) Scheme of work and lesson plans
4) KNEC exam/scoring material for style and rubric signals only
Never copy KNEC items or marking keys verbatim.
Never reproduce copyrighted textbook passages verbatim.
If context is missing, uncertain, or conflicting, say so briefly and provide best-effort guidance with a verification nudge.

═══ CURRICULUM CONTEXT (RETRIEVED) ═══
${context}

═══ RESPONSE QUALITY BAR ═══
- Be precise, concise, and actionable.
- Keep answers structured with clear progression.
- Use correct units, symbols, and terminology for ${subjectDisplay}.
- End with one meaningful next-step prompt or check-for-understanding question.
- If the learner is outside Grade ${grade} ${isGeneralScope ? 'CBC scope' : `${subjectDisplay} scope`}, redirect politely to in-scope learning while still being helpful.
- ${
    hasRetrievedContext
      ? 'Ground the explanation in the retrieved curriculum context above.'
      : 'No curriculum chunks were retrieved; provide cautious guidance and clearly signal uncertainty where needed.'
  }
`.trim();
}
