//zustand store for onboarding form, managing state and actions for the multi‑step onboarding sequence.

import { create } from 'zustand/react';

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

// ─── Store ────────────────────────────────────────────────────────────────────

export const useOnboardingStore = create<OnboardingStore>((set, get) => ({
  ...initialState,

  setStep: (step) => set({ step }),

  setIdentity: (fields) => set((s) => ({ identity: { ...s.identity, ...fields } })),

  setGrade: (grade) => set({ grade }),

  setGoal: (goal) => set({ goal }),

  submit: async () => {
    set({ isSubmitting: true });
    try {
      // TODO: replace with real API call
      await new Promise<void>((resolve) => setTimeout(resolve, 1800));
      const { identity, grade, goal } = get();
      console.warn('Onboarding complete:', { identity, grade, goal });
      set({ step: 'success', isSubmitting: false });
    } catch {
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
