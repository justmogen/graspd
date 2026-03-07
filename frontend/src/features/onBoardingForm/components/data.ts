// ─── Onboarding constants ────────────────────────────────────────────────────

export const SCHOOL_SEED: string[] = ['La Salle', 'Appleton Schools'];

/**
 * Grades supported: CBC Primary (1-6) + CBC Junior Secondary (7-9).
 * Maps to curriculum_type enum in student_profiles.
 */
export const GRADES = Array.from({ length: 9 }, (_, i) => i + 1);

export const GRADE_GROUPS = [
  { label: 'CBC Primary', sublabel: 'Grades 1 – 6', grades: [1, 2, 3, 4, 5, 6] },
  { label: 'CBC Junior Secondary', sublabel: 'Grades 7 – 9', grades: [7, 8, 9] },
] as const;

/** Per-grade display config for the horizontal card selector */
export interface GradeCardConfig {
  grade: number;
  icon: string; // Material Symbols icon name
  label: string;
}

export const GRADE_CARDS: GradeCardConfig[] = [
  { grade: 1, icon: 'child_care', label: 'Grade 1' },
  { grade: 2, icon: 'toys', label: 'Grade 2' },
  { grade: 3, icon: 'draw', label: 'Grade 3' },
  { grade: 4, icon: 'local_library', label: 'Grade 4' },
  { grade: 5, icon: 'psychology', label: 'Grade 5' },
  { grade: 6, icon: 'auto_stories', label: 'Grade 6' },
  { grade: 7, icon: 'science', label: 'Grade 7' },
  { grade: 8, icon: 'biotech', label: 'Grade 8' },
  { grade: 9, icon: 'architecture', label: 'Grade 9' },
];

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
