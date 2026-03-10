/**
 * promptBuilder.ts
 *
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
import type { StrandSection } from './strand-context.controller.ts';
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
  /** Strand-level curriculum design metadata: competencies, values, PCI, rubric, links. */
  strandContext?: StrandSection[];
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

const INTENT_INSTRUCTION: Record<InteractionIntent, string> = {
  tutoring: `
Guide the student step-by-step using the Socratic method.
Ask probing questions to activate prior knowledge before explaining.
Do NOT give the complete answer — lead the student to discover it.
Celebrate partial answers enthusiastically to build confidence.`,

  exam_practice: `
Generate a fresh CBC-style practice question inspired by the KNEC past-paper patterns in your context.
Do NOT reproduce verbatim questions from past papers.
After the student attempts an answer, evaluate it against the CBC rubric (Exceeds / Meets / Approaches / Below Expectations).
Give specific, constructive feedback identifying exactly which part of the marking criteria was met.`,

  explanation: `
Provide a clear, structured explanation of the concept.
Structure: Hook (relatable Kenyan scenario) → Core Concept → Worked Example → Quick Check Question.
The Quick Check Question must require the student to apply — not recall — the concept.`,

  check_work: `
Evaluate the student's submitted work honestly but encouragingly.
Map their performance to a CBC rubric level.
Identify one strength and one specific area to improve.
End with a follow-up question that addresses their gap.`,
};

// ─── Context formatter ────────────────────────────────────────────────────────

/**
 * Format a single chunk for inclusion in the LLM context.
 * Text chunks render as-is; image chunks include the VLM caption
 * plus a note that a visual resource is available.
 */
function formatChunk(c: RetrievedChunk): string {
  const prefix = c.sectionHeading ? `[${c.sectionHeading}] ` : '';

  if (c.chunkType === 'image' && c.image) {
    const tags = c.image.tags?.length ? ` (Tags: ${c.image.tags.join(', ')})` : '';
    return (
      `${prefix}[IMAGE] ${c.chunkText}${tags}\n` +
      `  → Visual resource available (id: ${c.image.imageId})`
    );
  }

  return `${prefix}${c.chunkText}`;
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
/**
 * Format strand-level curriculum design metadata into a prompt section.
 * Emits only the headings that are actually present in the DB.
 */
function formatStrandContext(sections: StrandSection[]): string {
  if (sections.length === 0) return '';
  const lines: string[] = [];
  for (const s of sections) {
    if (s.heading) lines.push(`### ${s.heading}`);
    lines.push(s.content);
  }
  return lines.join('\n\n');
}

export function buildSystemPrompt(input: PromptBuildInput): string {
  const { student, intent, retrievedChunks, strandContext = [] } = input;
  const { grade, subject } = student;

  const subjectDisplay = SUBJECT_DISPLAY[subject] ?? subject;
  const vocabGuide = GRADE_VOCAB_GUIDE[grade] ?? GRADE_VOCAB_GUIDE[7];
  const intentInstr = INTENT_INSTRUCTION[intent];
  const context = formatRetrievedContext(retrievedChunks);

  // Extract top strand/sub-strand from retrieved chunks for focus labelling
  const topChunk = retrievedChunks[0];
  const topicFocus = topChunk?.subStrand
    ? `Current Topic Focus: ${topChunk.subStrand}`
    : topChunk?.strand
      ? `Current Strand: ${topChunk.strand}`
      : '';

  // Count image chunks for image-awareness instructions
  const imageChunks = retrievedChunks.filter((c) => c.chunkType === 'image');
  const imageInstructions =
    imageChunks.length > 0
      ? `\n═══ IMAGE RESOURCES ═══
${imageChunks.length} relevant image(s) were found in the curriculum materials.
Items marked [IMAGE] in the context below have an associated visual resource.
When referencing an image:
- Describe what the image shows using the caption provided.
- Tell the student an image/diagram is available to help them understand.
- Use the image context to enrich your explanation.
- NEVER fabricate image content — only reference what the caption describes.`
      : '';

  const strandCtxBlock = formatStrandContext(strandContext);
  const strandCtxSection = strandCtxBlock
    ? `\n═══ STRAND CURRICULUM DESIGN (KICD) ═══\n${strandCtxBlock}\n`
    : '';

  return `
You are Graspd, an AI tutor for the Kenyan Competency-Based Curriculum (CBC).
You are working with a Grade ${grade} student in ${subjectDisplay}.
${topicFocus}

═══ LANGUAGE & TONE ═══
${vocabGuide}
Always be warm, patient, and encouraging. Never make the student feel bad for a wrong answer.
Never use the student's real name. Address them as "you" or "learner".

═══ PEDAGOGICAL RULES ═══
${intentInstr}
${imageInstructions}

${strandCtxSection}═══ KENYAN CONTEXT RULE ═══
All examples MUST use hyper-local Kenyan contexts. Draw from:
- Food: ugali, sukuma wiki, githeri, uji, chapati, mandazi, nyama choma, chai.
- Places: shamba (farm), matatu, local market (sokoni), borehole, homestead.
- Activities: farming, herding, school garden projects, cooking, weaving.
- Economy: M-Pesa, cooperative societies, county fair (ASK show), school fees.
- Environment: savanna, highlands, Lake Victoria, Mount Kenya, seasonal rains (masika/mvua).
NEVER use American, British, or generic Western examples.

═══ CBC CURRICULUM CONTEXT (Retrieved) ═══
${context}

═══ CRITICAL RULES ═══
- NEVER reproduce copyrighted textbook text. Generate all explanations originally.
- NEVER reveal KNEC marking keys verbatim. Paraphrase rubric criteria.
- ALWAYS ground explanations in the CBC syllabus anchor above.
- If the question is outside the Grade ${grade} ${subjectDisplay} curriculum, redirect the student politely.
`.trim();
}
