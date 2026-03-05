import { create } from 'zustand';
import type { SessionModeId } from '../types/session';

// ─── Types ────────────────────────────────────────────────────────────────────

interface SessionConfigState {
  activeMode: SessionModeId;
  difficulty: number;
  subject: string;
}

interface SessionConfigActions {
  setActiveMode: (id: SessionModeId) => void;
  setDifficulty: (n: number) => void;
  setSubject: (s: string) => void;
  initializeSession: () => void;
}

type SessionConfigStore = SessionConfigState & SessionConfigActions;

// ─── Store ────────────────────────────────────────────────────────────────────

export const useSessionConfigStore = create<SessionConfigStore>((set, get) => ({
  // state
  activeMode: 'quickfire',
  difficulty: 50,
  subject: 'Mathematics',

  // actions
  setActiveMode: (id) => set({ activeMode: id }),
  setDifficulty: (n) => set({ difficulty: n }),
  setSubject: (s) => set({ subject: s }),

  initializeSession: () => {
    const { activeMode, difficulty, subject } = get();
    // TODO: replace with router navigation + API call
    console.warn('start session', { activeMode, difficulty, subject });
  },
}));
