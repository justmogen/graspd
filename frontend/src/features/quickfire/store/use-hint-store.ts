import { create } from 'zustand';

type HintStore = {
  expandedHint: number;
  unlockedHints: number[];
  unlockTimers: Record<number, number>;
  activeCountdownHint: number | null;
  countdownIntervalId: number | null;

  toggleHint: (index: number, totalHints: number) => void;
  startCountdown: (index: number, totalHints: number) => void;
  resetHints: () => void;
};

export const useHintStore = create<HintStore>((set, get) => ({
  expandedHint: 0,
  unlockedHints: [0],
  unlockTimers: {},
  activeCountdownHint: null,
  countdownIntervalId: null,

  toggleHint: (index, totalHints) => {
    const { unlockedHints, expandedHint } = get();

    if (!unlockedHints.includes(index)) return;

    const nextExpanded = expandedHint === index ? -1 : index;

    set({ expandedHint: nextExpanded });

    if (nextExpanded >= 0) {
      get().startCountdown(nextExpanded, totalHints);
    }
  },

  startCountdown: (index, totalHints) => {
    const nextHintIndex = index + 1;
    const { unlockedHints, activeCountdownHint, countdownIntervalId, unlockTimers } = get();

    if (nextHintIndex >= totalHints) return;
    if (unlockedHints.includes(nextHintIndex)) return;
    if (activeCountdownHint === nextHintIndex) return;
    if (unlockTimers[nextHintIndex] !== undefined) return;

    if (countdownIntervalId !== null) {
      window.clearInterval(countdownIntervalId);
    }

    let timeRemaining = 30;

    const intervalId = window.setInterval(() => {
      timeRemaining -= 1;

      if (timeRemaining > 0) {
        set((state) => ({
          unlockTimers: {
            ...state.unlockTimers,
            [nextHintIndex]: timeRemaining,
          },
        }));
        return;
      }

      window.clearInterval(intervalId);

      set((state) => {
        const nextUnlocked = state.unlockedHints.includes(nextHintIndex)
          ? state.unlockedHints
          : [...state.unlockedHints, nextHintIndex];

        const nextTimers = { ...state.unlockTimers };
        delete nextTimers[nextHintIndex];

        return {
          unlockedHints: nextUnlocked,
          unlockTimers: nextTimers,
          activeCountdownHint: null,
          countdownIntervalId: null,
        };
      });
    }, 1000);

    set({
      activeCountdownHint: nextHintIndex,
      countdownIntervalId: intervalId,
    });
  },

  resetHints: () => {
    const { countdownIntervalId } = get();

    if (countdownIntervalId !== null) {
      window.clearInterval(countdownIntervalId);
    }

    set({
      expandedHint: 0,
      unlockedHints: [0],
      unlockTimers: {},
      activeCountdownHint: null,
      countdownIntervalId: null,
    });
  },
}));
