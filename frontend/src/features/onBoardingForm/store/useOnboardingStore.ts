import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import type { ExtendedOnboardingState, Grade, Pace, ContentFormat } from '../components/data';
import { INITIAL_STATE, MAX_GOALS } from '../components/data';

// ─── Store Interface ──────────────────────────────────────────────────────────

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
  reset: () => void;
}

// ─── Store ────────────────────────────────────────────────────────────────────

export const useOnboarding = create<OnboardingStore>()(
  devtools((set) => ({
    ...INITIAL_STATE,

    setGrade: (g) => set({ grade: g }),

    toggleGoal: (id) =>
      set((state) => {
        const exists = state.goals.includes(id);
        if (!exists && state.goals.length >= MAX_GOALS) return state;
        return {
          goals: exists ? state.goals.filter((g) => g !== id) : [...state.goals, id],
        };
      }),

    setPace: (p) => set({ pace: p }),
    setFormat: (f) => set({ format: f }),

    toggleChallenge: (id) =>
      set((state) => ({
        challenges: state.challenges.includes(id)
          ? state.challenges.filter((c) => c !== id)
          : [...state.challenges, id],
      })),

    setField: (key, value) => set({ [key]: value } as unknown as OnboardingStore),

    reset: () => set(INITIAL_STATE),
  })),
);
