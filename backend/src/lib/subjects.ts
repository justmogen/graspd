/**
 * Canonical CBC subject identifiers, used as the single source of truth
 * for Zod validation and DB queries across the backend.
 *
 * Consumers:
 *   - features/rag/rag.controller.ts
 *   - features/rag/strand-context.controller.ts
 */

export const SUBJECT_IDS = [
  'mathematics',
  'english',
  'kiswahili',
  'integrated_science',
  'social_studies',
  'agriculture_and_nutrition',
  'creative_arts_and_sports',
  'pre_technical_studies',
  'cre',
  'ire',
  'hre',
  'general',
] as const;

export type SubjectId = (typeof SUBJECT_IDS)[number];
