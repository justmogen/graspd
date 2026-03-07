// ─── Onboarding constants ────────────────────────────────────────────────────

export const SCHOOL_SEED: string[] = ['La Salle', 'Appleton Schools'];

export const GRADES = Array.from({ length: 10 }, (_, i) => i + 1);

// ─── Goal config ──────────────────────────────────────────────────────────────

export interface GoalConfig {
  id: 'understand' | 'exams' | 'both';
  title: string;
  description: string;
  accentColor: string;
  bgColor: string;
  borderColor: string;
}

export const GOALS_CONFIG: GoalConfig[] = [
  {
    id: 'understand',
    title: 'Understand Deeply',
    description:
      'Master complex concepts with first-principle breakdowns and intuitive explanations tailored to your level.',
    accentColor: '#38BDF8',
    bgColor: 'rgba(56, 189, 248, 0.1)',
    borderColor: 'rgba(56, 189, 248, 0.35)',
  },
  {
    id: 'exams',
    title: 'Prepare for Exams',
    description:
      'Targeted, high-yield practice sessions focused on maximising scores and building exam confidence.',
    accentColor: '#FF8787',
    bgColor: 'rgba(255, 135, 135, 0.1)',
    borderColor: 'rgba(255, 135, 135, 0.35)',
  },
  {
    id: 'both',
    title: 'Both',
    description:
      'A balanced programme blending conceptual mastery with rigorous exam preparation for complete academic growth.',
    accentColor: '#6467f2',
    bgColor: 'rgba(100, 103, 242, 0.1)',
    borderColor: 'rgba(100, 103, 242, 0.35)',
  },
];

// ─── Step metadata ────────────────────────────────────────────────────────────

export const STEP_LABELS = {
  identity: 'Identity & School',
  grade: 'Grade Selection',
  goals: 'Learning Goals',
} as const;

export const STEP_ORDER = ['identity', 'grade', 'goals'] as const;
export type ProgressStep = (typeof STEP_ORDER)[number];
