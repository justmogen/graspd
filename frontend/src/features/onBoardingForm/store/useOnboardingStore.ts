//zustand store for onboarding form, managing state and actions for the multi‑step onboarding sequence.

import { create } from 'zustand/react';

import api from '@/lib/api-client';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface IdentityForm {
  firstName: string;
  lastName: string;
  schoolName: string;
}

export type LearningGoal = 'understand' | 'exams' | 'both';

export type OnboardingStep = 'identity' | 'grade' | 'goals' | 'success';

export interface OnboardingStore {
  // ── State ─────────────────────────────────────────────────────────────────
  step: OnboardingStep;
  identity: IdentityForm;
  grade: number | null;
  goal: LearningGoal | null;
  isSubmitting: boolean;

  // ── Actions ───────────────────────────────────────────────────────────────
  setStep: (step: OnboardingStep) => void;
  setIdentity: (fields: Partial<IdentityForm>) => void;
  setGrade: (grade: number) => void;
  setGoal: (goal: LearningGoal) => void;
  submit: () => Promise<void>;
  reset: () => void;
}

// ─── Initial state ────────────────────────────────────────────────────────────

const initialState = {
  step: 'identity' as OnboardingStep,
  identity: { firstName: '', lastName: '', schoolName: '' },
  grade: null,
  goal: null,
  isSubmitting: false,
};

// Map frontend learning-goal labels → backend enum values (POST /api/me)
const GOAL_MAP = {
  understand: 'deep_understanding',
  exams: 'exam_readiness',
  both: 'both',
} as const;

// ─── Store ────────────────────────────────────────────────────────────────────

export const useOnboardingStore = create<OnboardingStore>((set, get) => ({
  ...initialState,

  setStep: (step) => set({ step }),

  setIdentity: (fields) => set((s) => ({ identity: { ...s.identity, ...fields } })),

  setGrade: (grade) => set({ grade }),

  setGoal: (goal) => set({ goal }),

  submit: async () => {
    const { identity, grade, goal } = get();

    if (!grade || !goal) {
      console.error('[onboarding] grade and goal are required before submitting');
      return;
    }

    set({ isSubmitting: true });
    try {
      await api.post('/me', {
        firstName: identity.firstName,
        lastName: identity.lastName || undefined,
        schoolName: identity.schoolName || undefined,
        grade,
        learningGoal: GOAL_MAP[goal],
      });
      set({ step: 'success', isSubmitting: false });
    } catch (err) {
      console.error('[onboarding] submit failed:', err);
      set({ isSubmitting: false });
    }
  },

  reset: () => set(initialState),
}));

// ─── Typed selector hook ──────────────────────────────────────────────────────
// Thin wrapper so consumers import one symbol and get full type inference
// without depending on @typescript-eslint resolving Zustand's conditional
// package exports (which fails under moduleResolution: "bundler").

export function useOnboarding<T>(selector: (s: OnboardingStore) => T): T {
  return useOnboardingStore(selector);
}
