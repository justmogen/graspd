/**
 * Static demo data for features that don't have backend APIs yet.
 * Mastery and learning path will come from a student progress API
 * once progress tracking is implemented.
 */

import type { LearningStep } from './types';

/* ─── Demo learning path (static until progress API exists) ── */

export const DEMO_LEARNING_PATH: LearningStep[] = [
  {
    id: 'step-1',
    label: 'Introduction to Primes',
    status: 'completed',
    detail: 'Completed yesterday',
  },
  { id: 'step-2', label: 'Prime Factorization', status: 'active', detail: 'Active Session' },
  { id: 'step-3', label: 'Least Common Multiple', status: 'locked', detail: 'Locked' },
  { id: 'step-4', label: 'Greatest Common Divisor', status: 'locked', detail: 'Locked' },
];

export const DEMO_MASTERY = {
  percentage: 75,
  strandLabel: 'Numbers',
  completedSteps: 3,
  totalSteps: 4,
};
