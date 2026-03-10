/**
 * profile-config.ts — Render-independent constants and derivations.
 *
 * Exports:
 *   - deriveCurriculumLabel
 *   - GOAL_OPTIONS
 *   - MODE_OPTIONS
 */

import { BookOpen, Trophy, Layers } from 'lucide-react';

import type { StudentProfile } from '../types';

// ─── Derivations ──────────────────────────────────────────────────────────────

export function deriveCurriculumLabel(grade: number | null): string | null {
  if (!grade) return null;
  if (grade <= 6) return 'CBC Primary';
  if (grade <= 9) return 'CBC Junior Secondary';
  return 'KCSE Secondary';
}

// ─── Goal options ─────────────────────────────────────────────────────────────

export interface GoalOption {
  id: NonNullable<StudentProfile['learningGoal']>;
  label: string;
  description: string;
  icon: React.ElementType;
}

export const GOAL_OPTIONS: GoalOption[] = [
  {
    id: 'deep_understanding',
    label: 'Deep Understanding',
    description: 'Master concepts thoroughly through guided explanations',
    icon: BookOpen,
  },
  {
    id: 'exam_readiness',
    label: 'Exam Readiness',
    description: 'Practice, recall and ace your upcoming exams',
    icon: Trophy,
  },
  {
    id: 'both',
    label: 'Both',
    description: 'Balanced mastery and exam performance',
    icon: Layers,
  },
];

// ─── Mode options ─────────────────────────────────────────────────────────────

export interface ModeOption {
  id: NonNullable<StudentProfile['defaultMode']>;
  label: string;
  icon: string;
  description: string;
}

export const MODE_OPTIONS: ModeOption[] = [
  {
    id: 'deep_dive',
    label: 'Deep Dive',
    icon: 'psychology',
    description: 'Thorough, structured explanations',
  },
  {
    id: 'quickfire',
    label: 'Quickfire',
    icon: 'bolt',
    description: 'Rapid Q&A for quick revision',
  },
];
