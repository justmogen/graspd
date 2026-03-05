/**
 * data.ts — Central type definitions and static option configs for the
 * onboarding flow. Keeping domain-level data here means components stay
 * thin and are easy to test or re-use in isolation.
 *
 * Grade uses a strict string-union so any invalid grade ID is caught at
 * compile time across the entire component tree.
 */

// ─── Primitive Types ────────────────────────────────────────────────────────

/** Grade IDs correspond to Kenyan CBC levels G1–G10. */
export type Grade =
  | 'g1' | 'g2' | 'g3' | 'g4' | 'g5'
  | 'g6' | 'g7' | 'g8' | 'g9' | 'g10';

export type Pace = 'fast' | 'moderate' | 'depth';
export type ContentFormat = 'text' | 'visual' | 'interactive';

// ─── State Shapes ───────────────────────────────────────────────────────────

/** Core onboarding payload sent to the backend on submit. */
export interface OnboardingState {
  grade: Grade;
  goals: string[];       // IDs of selected goals (max MAX_GOALS)
  pace: Pace;
  format: ContentFormat;
  challenges: string[];  // IDs of selected challenge pills
}

/** Extended state — adds personal info fields + UI flags. */
export interface ExtendedOnboardingState extends OnboardingState {
  fullName: string;
  school: string;
  parentName: string;
  specificNeeds: string;
  strengthsInterests: string;
  consentEmail: boolean;
  isSubmitting: boolean;
}

/** Prop interface kept for backwards-compatibility. */
export interface OnboardingProps {
  initialStep?: number;
  onComplete?: (data: OnboardingState) => void;
}

// ─── Initial / Default State ────────────────────────────────────────────────

export const INITIAL_STATE: ExtendedOnboardingState = {
  grade:             'g7',
  goals:             ['goal-2'], // Default: 'Master Daily Lessons'
  pace:              'moderate',
  format:            'visual',
  challenges:        [],
  // fullName:          '',
  // school:            '',
  // parentName:        '',
  // specificNeeds:     '',
  // strengthsInterests: '',
  // consentEmail:      false,
  // isSubmitting:      false,
};

// ─── Goal Options ────────────────────────────────────────────────────────────

export interface GoalOption {
  id: string;
  label: string;
}

/** Maximum number of goals a user may select. */
export const MAX_GOALS = 3;

export const GOAL_OPTIONS: GoalOption[] = [
  { id: 'goal-1', label: 'Ace Mock Exams'            },
  { id: 'goal-2', label: 'Master Daily Lessons'      },
  { id: 'goal-3', label: 'Deep Concept Mastery'      },
  { id: 'goal-4', label: 'Improve Assignment Grades' },
  { id: 'goal-5', label: 'Exam Anxiety Prep'         },
];

// ─── Grade Config ─────────────────────────────────────────────────────────────

export interface GradeConfig {
  id: Grade;
  label: string;
  /** School tier shown beneath the grade number. */
  sub: string;
}

/**
 * Derived once at module load — avoids re-computing the array on every render.
 * Maps grades to their CBC school tier label.
 */
export const GRADE_CONFIGS: GradeConfig[] = Array.from({ length: 10 }, (_, i) => {
  const level = i + 1;
  const sub =
    level <= 6 ? 'Primary' :
    level <= 9 ? 'Junior Secondary' :
    'Senior Secondary';
  return { id: `g${level}` as Grade, label: `G${level}`, sub };
});

// ─── Pace Options ─────────────────────────────────────────────────────────────

export interface PaceOption {
  id: Pace;
  label: string;
  desc: string;
}

export const PACE_OPTIONS: PaceOption[] = [
  { id: 'fast',     label: 'Fast-paced', desc: 'Quick summaries'   },
  { id: 'moderate', label: 'Moderate',   desc: 'Balanced depth'    },
  { id: 'depth',    label: 'In-depth',   desc: 'Deep exploration'  },
];

// ─── Format Options ───────────────────────────────────────────────────────────

export interface FormatOption {
  id: ContentFormat;
  label: string;
}

export const FORMAT_OPTIONS: FormatOption[] = [
  { id: 'text',        label: 'Text-heavy'  },
  { id: 'visual',      label: 'Visual Aids' },
  { id: 'interactive', label: 'Interactive' },
];

// ─── Challenge Options ────────────────────────────────────────────────────────

export interface ChallengeOption {
  id: string;
  label: string;
}

export const CHALLENGE_OPTIONS: ChallengeOption[] = [
  { id: 'procrastination', label: 'Procrastination'  },
  { id: 'time-mgmt',      label: 'Time Management'  },
  { id: 'complex-topics', label: 'Complex Topics'   },
  { id: 'staying-focused',label: 'Staying Focused'  },
  { id: 'memory',         label: 'Remembering Info' },
];