import { create } from 'zustand';
import type { SessionModeId, DifficultyLevel } from '../types/session';
import { createSession } from '@/lib/session-api';

// ─── Types ────────────────────────────────────────────────────────────────────

interface SessionConfigState {
  activeMode: SessionModeId;
  difficulty: DifficultyLevel;
  subject: string;
  questionDensity: number;
  aiHints: boolean;
  strictTimer: boolean;
  sessionId: string | null;
  isStarting: boolean;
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
  sessionId: null,
  isStarting: false,

  // actions
  setActiveMode: (id) => set({ activeMode: id }),
  setDifficulty: (level) => set({ difficulty: level }),
  setSubject: (s) => set({ subject: s }),
  setQuestionDensity: (n) => set({ questionDensity: n }),
  toggleAiHints: () => set((s) => ({ aiHints: !s.aiHints })),
  toggleStrictTimer: () => set((s) => ({ strictTimer: !s.strictTimer })),

  initializeSession: async () => {
    const state = get();
    set({ isStarting: true });

    try {
      // Map display subject (e.g. "Mathematics") to DB enum value (e.g. "mathematics")
      const subjectId = state.subject.toLowerCase().replace(/ /g, '_');

      const session = await createSession({
        // frontend uses 'deep-dive' (hyphen); backend enum uses 'deep_dive' (underscore)
        mode: state.activeMode === 'deep-dive' ? 'deep_dive' : 'quickfire',
        subject: subjectId,
      });

      set({ sessionId: session.id, isStarting: false });

      // Navigate — useNavigate can't be called inside Zustand, so we export
      // the sessionId and navigate from the component. See section 6b below.
      // OR: use a global router ref. See note at bottom of this section.
    } catch (err) {
      set({ isStarting: false });
      console.error('[session] failed to create session:', err);
    }
  },
}));
