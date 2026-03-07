import { create } from 'zustand';
import type { SessionModeId, DifficultyLevel } from '../types/session';

// ─── Types ────────────────────────────────────────────────────────────────────

interface SessionConfigState {
  activeMode: SessionModeId;
  difficulty: DifficultyLevel;
  subject: string;
  questionDensity: number;
  aiHints: boolean;
  strictTimer: boolean;
}

interface SessionConfigActions {
  setActiveMode: (id: SessionModeId) => void;
  setDifficulty: (level: DifficultyLevel) => void;
  setSubject: (s: string) => void;
  setQuestionDensity: (n: number) => void;
  toggleAiHints: () => void;
  toggleStrictTimer: () => void;
  initializeSession: () => Promise<void>;
}

type SessionConfigStore = SessionConfigState & SessionConfigActions;

// ─── Store ────────────────────────────────────────────────────────────────────

export const useSessionConfigStore = create<SessionConfigStore>((set, get) => ({
  // state
  activeMode: 'quickfire',
  difficulty: 'medium',
  subject: 'Mathematics',
  questionDensity: 20,
  aiHints: false,
  strictTimer: false,

  // actions
  setActiveMode: (id) => set({ activeMode: id }),
  setDifficulty: (level) => set({ difficulty: level }),
  setSubject: (s) => set({ subject: s }),
  setQuestionDensity: (n) => set({ questionDensity: n }),
  toggleAiHints: () => set((s) => ({ aiHints: !s.aiHints })),
  toggleStrictTimer: () => set((s) => ({ strictTimer: !s.strictTimer })),

  initializeSession: () => {
    const state = get();
    // TODO: replace with router navigation + API call
    console.warn('start session', {
      activeMode: state.activeMode,
      subject: state.subject,
      questionDensity: state.questionDensity,
      aiHints: state.aiHints,
      strictTimer: state.strictTimer,
    });
    return Promise.resolve();
  },
}));
