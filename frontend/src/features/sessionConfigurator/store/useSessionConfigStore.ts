import { create } from 'zustand';
import type { SessionModeId, DifficultyLevel } from '../types/session';

interface SessionConfigState {
  activeMode: SessionModeId;
  difficulty: DifficultyLevel;
  subject: string;
  questionDensity: number;
  aiHints: boolean;
  strictTimer: boolean;
  timerMinutes: number;
}

interface SessionConfigActions {
  setActiveMode: (id: SessionModeId) => void;
  setDifficulty: (level: DifficultyLevel) => void;
  setSubject: (s: string) => void;
  setQuestionDensity: (n: number) => void;
  toggleAiHints: () => void;
  toggleStrictTimer: () => void;
  setTimerMinutes: (n: number) => void;
  adjustTimer: (field: 'hours' | 'minutes', delta: number) => void;
}

type SessionConfigStore = SessionConfigState & SessionConfigActions;

export const useSessionConfigStore = create<SessionConfigStore>((set) => ({
  // state
  activeMode: 'quickfire',
  difficulty: 'medium',
  subject: 'mathematics', // stored as subject ID matching tutoring SUBJECTS
  questionDensity: 20,
  aiHints: false,
  strictTimer: false,
  timerMinutes: 60,

  // actions
  setActiveMode: (id) => set({ activeMode: id }),
  setDifficulty: (level) => set({ difficulty: level }),
  setSubject: (s) => set({ subject: s }),
  setQuestionDensity: (n) => set({ questionDensity: n }),
  toggleAiHints: () => set((s) => ({ aiHints: !s.aiHints })),
  toggleStrictTimer: () => set((s) => ({ strictTimer: !s.strictTimer })),
  setTimerMinutes: (n) => set({ timerMinutes: Math.max(0, Math.min(240, n)) }),
  adjustTimer: (field, delta) =>
    set((s) => {
      const step = field === 'hours' ? 60 : 5;
      const next = s.timerMinutes + delta * step;
      return { timerMinutes: Math.max(0, Math.min(240, next)) };
    }),
}));
