/**
 * Prompt Index — Central registry of all Graspd LLM prompts.
 *
 * This file re-exports all prompt modules for centralized management
 * and future prompt versioning/A-B testing capabilities.
 *
 * Prompt specs are stored as Markdown in /prompts/ for auditability.
 * Runtime prompt builders live in TypeScript modules and are consumed by feature code.
 * This registry tracks prompt metadata across both forms.
 */

export interface PromptMetadata {
  id: string;
  name: string;
  description: string;
  filePath: string;
  category: 'rag';
  usedIn: string[]; // Feature modules that use this prompt
  version: string;
  lastUpdated: string;
}

export const PROMPT_REGISTRY: PromptMetadata[] = [
  {
    id: 'socratic-tutoring',
    name: 'Socratic Tutoring System Prompt',
    description:
      'Production-ready tutoring prompt (v2.0) with CBC-aligned competencies, source-priority enforcement, ' +
      'authentic Kenyan context bank, and grade-calibrated pedagogy. Supports tutoring, exam_practice, ' +
      'explanation, and check_work intents.',
    filePath: 'backend/src/prompts/rag/socratic-tutoring.md',
    category: 'rag',
    usedIn: ['rag/rag.controller.ts', 'rag/promptBuilder.ts'],
    version: '2.0',
    lastUpdated: '2026-03-24',
  },
  {
    id: 'query-rewriter',
    name: 'Query Rewriter & Intent Classifier',
    description:
      'v2.0 rewrite engine for standalone retrieval queries with intent classification, ' +
      'confidence scoring, and dynamic content bucket weighting.',
    filePath: 'backend/src/prompts/rag/query-rewriter.md',
    category: 'rag',
    usedIn: ['rag/queryRewriter.ts', 'rag/rag.controller.ts'],
    version: '2.0',
    lastUpdated: '2026-03-25',
  },
  {
    id: 'qa-generator',
    name: 'Q&A Pair Generation',
    description:
      'v2.0 QA generation prompt with CBC competency-aligned question design and ' +
      "stronger grade-calibrated Bloom's taxonomy mapping.",
    filePath: 'backend/src/prompts/rag/qa-generator.md',
    category: 'rag',
    usedIn: ['rag/qaGenerator.ts', 'admin/admin.service.ts'],
    version: '2.0',
    lastUpdated: '2026-03-25',
  },
];

/**
 * Get prompt metadata by ID
 */
export function getPromptMetadata(id: string): PromptMetadata | undefined {
  return PROMPT_REGISTRY.find((p) => p.id === id);
}

/**
 * Get all prompts in a category
 */
export function getPromptsByCategory(category: 'rag'): PromptMetadata[] {
  return PROMPT_REGISTRY.filter((p) => p.category === category);
}

/**
 * Future: Prompt versioning system
 *
 * When implementing A/B testing or version management:
 * 1. Add version field to prompts
 * 2. Create prompt-versions table in DB
 * 3. Track which version was used per session
 * 4. Measure outcome metrics (marks, student engagement) per version
 * 5. Roll out better performing versions
 */
