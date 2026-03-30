//zustand store for onboarding form, managing state and actions for the multi‑step onboarding sequence.

import { create } from 'zustand/react';
import { toast } from 'sonner';

import api from '@/lib/api-client';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface IdentityForm {
  firstName: string;
  lastName: string;
  schoolName: string;
}

export type OnboardingStep = 'identity' | 'grade';

export interface OnboardingStore {
  // ── State ─────────────────────────────────────────────────────────────────
  step: OnboardingStep;
  identity: IdentityForm;
  grade: number | null;
  isSubmitting: boolean;

  // ── Actions ───────────────────────────────────────────────────────────────
  setStep: (step: OnboardingStep) => void;
  setIdentity: (fields: Partial<IdentityForm>) => void;
  setGrade: (grade: number) => void;
  submit: () => Promise<void>;
  reset: () => void;
}

// ─── Initial state ────────────────────────────────────────────────────────────

const initialState = {
  step: 'identity' as OnboardingStep,
  identity: { firstName: '', lastName: '', schoolName: '' },
  grade: null,
  isSubmitting: false,
};

export const useOnboardingStore = create<OnboardingStore>((set, get) => ({
  ...initialState,

  setStep: (step) => set({ step }),

  setIdentity: (fields) => set((s) => ({ identity: { ...s.identity, ...fields } })),

  setGrade: (grade) => set({ grade }),

  submit: async () => {
    const { identity, grade } = get();

    if (!grade) {
      console.error('[onboarding] grade is required before submitting');
      return;
    }

    set({ isSubmitting: true });
    try {
      await api.post('/me', {
        firstName: identity.firstName,
        lastName: identity.lastName || undefined,
        schoolName: identity.schoolName || undefined,
        grade,
        learningGoal: 'both', // Omitted from UI, defaults to both
      });
      set({ isSubmitting: false });
      toast.success('Welcome to Graspd!');
      // Redirection is handled naturally by __root auth invalidations.
    } catch (err) {
      console.error('[onboarding] submit failed:', err);
      toast.error('Failed to save profile. Please try again.');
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
