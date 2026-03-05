/**
 * context.tsx — lightweight zustand store for the onboarding flow.
 *
 * Using zustand eliminates the need for a <Provider> wrapper and reduces
 * boilerplate compared with React context + useReducer. Components simply
 * call the exported `useOnboarding` hook to read values and dispatch actions.
 */

import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import type {
  ExtendedOnboardingState,
  Grade,
  Pace,
  ContentFormat,
} from './data';
import { INITIAL_STATE, MAX_GOALS } from './data';

// Store interface (state + actions) 

interface OnboardingStore extends ExtendedOnboardingState {
  setGrade: (g: Grade) => void;
  toggleGoal: (id: string) => void;
  setPace: (p: Pace) => void;
  setFormat: (f: ContentFormat) => void;
  toggleChallenge: (id: string) => void;
  setField: <K extends keyof ExtendedOnboardingState>(
    key: K,
    value: ExtendedOnboardingState[K],
  ) => void;
  setSubmitting: (b: boolean) => void;
  reset: () => void;
}

// Create the zustand store 

export const useOnboarding = create<OnboardingStore>()(
  devtools((set, get) => ({
    ...INITIAL_STATE,

    setGrade: (g) => set({ grade: g }),

    toggleGoal: (id) =>
      set((state) => {
        const exists = state.goals.includes(id);
        if (!exists && state.goals.length >= MAX_GOALS) return state;
        return {
          goals: exists
            ? state.goals.filter((g) => g !== id)
            : [...state.goals, id],
        } as Partial<ExtendedOnboardingState>;
      }),

    setPace: (p) => set({ pace: p }),
    setFormat: (f) => set({ format: f }),

    toggleChallenge: (id) =>
      set((state) => ({
        challenges: state.challenges.includes(id)
          ? state.challenges.filter((c) => c !== id)
          : [...state.challenges, id],
      })),

    setField: (key, value) => set({ [key]: value } as any),

    setSubmitting: (b) => set({ isSubmitting: b }),

    reset: () => set(INITIAL_STATE),
  }))
);

