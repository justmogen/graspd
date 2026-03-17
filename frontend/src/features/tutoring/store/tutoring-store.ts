/**
 * Manages:
 *   - Selected subject and sub-strand
 *   - Chat message history (per-session, DB-backed)
 *   - Loading/streaming state
 *
 * Session lifecycle:
 *   1. Student lands on tutoring page → selectSubject() creates a subject-level
 *      session (no substrand). Welcome state shown in chat panel.
 *   2. Student clicks a sub-strand → selectTopic() creates a substrand-scoped
 *      session. A local AI welcome message is shown (no fake user seed).
 *   3. Student clicks subject name → returns to subject-level session with
 *      prior messages restored if any exist.
 *   4. On page refresh with sessionId in URL → session restored from store.
 *
 * Design principles (Finland + Singapore research):
 *   - Never put words in the student's mouth (no auto-sent fake user messages)
 *   - Show contextual welcome that orients and invites
 *   - Let the student initiate all real conversations
 *
 * Caching:
 *   - Session messages are cached in memory (messageCache) keyed by sessionId.
 *     getSessionMessages() is only called once per session per page lifetime.
 *   - Grade and student name come from useUserStore (synced from /api/me in __root.tsx)
 *     rather than being duplicated here.
 */

import { create } from 'zustand';

import type { ChatMessage } from '@/features/tutoring/types';
import { streamRagAsk } from '@/features/rag/api/rag-stream';
import { startSession, getSessionMessages } from '@/lib/session-api';
import { useUserStore } from '@/stores/user-store';

// ─── In-memory session message cache ─────────────────────────────────────────
// Avoids repeated DB fetches when the student navigates between sessions
// within the same page lifetime.
const messageCache = new Map<string, ChatMessage[]>();

interface TutoringState {
  subject: string;
  mode: 'deep_dive' | 'quickfire';
  activeStrandLabel: string | null;
  activeSubStrandId: string | null;
  activeSubStrandLabel: string | null;
  sessionId: string | null;

  messages: ChatMessage[];
  isStreaming: boolean;
  /** True while a session fetch/create is in-flight — prevents the welcome flash. */
  isLoadingSession: boolean;
  /** Timestamp when the current session started — used for the timer in context panel. */
  sessionStartedAt: Date;
  /** True after the student explicitly ends the session (disables input). */
  isEnded: boolean;
  /** Whether voice mode is active */
  voiceMode: boolean;

  setSubject: (subject: string) => void;
  setMode: (mode: 'deep_dive' | 'quickfire') => void;
  setSessionId: (id: string | null) => void;
  setIsEnded: (ended: boolean) => void;
  toggleVoiceMode: () => void;
  restoreSession: (id: string) => Promise<void>;
  selectSubject: (subjectId: string) => Promise<void>;
  selectTopic: (subStrandId: string, subStrandLabel: string, strandLabel: string) => Promise<void>;
  sendMessage: (text: string) => Promise<void>;
  clearChat: () => void;
}

let msgCounter = 0;
function nextId(): string {
  return `msg-${Date.now()}-${++msgCounter}`;
}

/** Strip lesson counts and CBC numbering: "1.1 Importance of…" → "Importance of…" */
function cleanLabel(label: string): string {
  return label
    .replace(/\s*\(\d+\s+lessons?\)/i, '')
    .replace(/^\d+\.\d+\s+/, '')
    .trim();
}

/** Read initial subject from URL so a full-page reload preserves the sidebar selection. */
function getInitialSubject(): string {
  try {
    return new URLSearchParams(window.location.search).get('subject') ?? 'mathematics';
  } catch {
    return 'mathematics';
  }
}

/** Read initial mode from URL (set by the session configurator). */
function getInitialMode(): 'deep_dive' | 'quickfire' {
  try {
    const raw = new URLSearchParams(window.location.search).get('mode');
    return raw === 'deep_dive' ? 'deep_dive' : 'quickfire';
  } catch {
    return 'quickfire';
  }
}

/** Restore ChatMessage[] from DB conversation messages. */
function toChat(
  dbMessages: { id: string; role: string; content: string; createdAt: string }[],
): ChatMessage[] {
  return dbMessages.map((m) => ({
    id: m.id,
    role: m.role as 'user' | 'assistant',
    content: m.content,
    createdAt: new Date(m.createdAt).getTime(),
  }));
}

export const useTutoringStore = create<TutoringState>((set, get) => ({
  subject: getInitialSubject(),
  mode: getInitialMode(),
  activeStrandLabel: null,
  activeSubStrandId: null,
  activeSubStrandLabel: null,
  sessionId: null,

  messages: [],
  isStreaming: false,
  isLoadingSession: false,
  sessionStartedAt: new Date(),
  isEnded: false,
  voiceMode: false,

  setSubject: (subject) => {
    const { subject: prev } = get();
    if (subject === prev) return;
    set({
      subject,
      activeStrandLabel: null,
      activeSubStrandId: null,
      activeSubStrandLabel: null,
      sessionId: null,
      messages: [],
    });
  },

  setMode: (mode) => set({ mode }),

  setSessionId: (id) => set({ sessionId: id }),

  setIsEnded: (ended) => set({ isEnded: ended }),

  toggleVoiceMode: () => set((state) => ({ voiceMode: !state.voiceMode })),

  restoreSession: async (id: string) => {
    // Serve from cache if already fetched this page lifetime
    const cached = messageCache.get(id);
    if (cached && cached.length > 0) {
      set({ sessionId: id, messages: cached });
      return;
    }

    set({ sessionId: id });
    try {
      const dbMessages = await getSessionMessages(id);
      if (dbMessages.length > 0) {
        const msgs = toChat(dbMessages);
        messageCache.set(id, msgs);
        set({ messages: msgs, isStreaming: false });
      }
    } catch {
      // History unavailable — student starts with a blank slate
    }
  },

  /* ─── Subject-level session ─────────────────────────────────────────────── */

  selectSubject: async (subjectId: string) => {
    const { subject: prev, mode, activeSubStrandId, sessionId: prevSessionId } = get();

    // Already at subject level for this subject with a session — no-op
    if (subjectId === prev && !activeSubStrandId && prevSessionId) return;

    // Mark loading — keep existing messages visible so there's no flash of empty state
    set({
      subject: subjectId,
      activeStrandLabel: null,
      activeSubStrandId: null,
      activeSubStrandLabel: null,
      sessionId: null,
      isLoadingSession: true,
      sessionStartedAt: new Date(),
      isEnded: false,
      // intentionally NOT clearing messages here — we clear them only when new ones arrive
    });

    try {
      const session = await startSession({ mode, subject: subjectId });
      const isNew = session.created !== false;

      if (!isNew && session.id) {
        // Check cache before hitting the DB
        const cached = messageCache.get(session.id);
        if (cached && cached.length > 0) {
          set({ sessionId: session.id, messages: cached, isLoadingSession: false });
          return;
        }

        try {
          const dbMessages = await getSessionMessages(session.id);
          if (dbMessages.length > 0) {
            const msgs = toChat(dbMessages);
            messageCache.set(session.id, msgs);
            // Atomic swap: replace old messages with history in one update
            set({ sessionId: session.id, messages: msgs, isLoadingSession: false });
            return;
          }
        } catch {
          /* fall through — show welcome */
        }
      }

      // New session (or no history) — only now clear messages (never flashed empty)
      set({ sessionId: session.id, messages: [], isLoadingSession: false });
    } catch {
      set({ isLoadingSession: false });
    }
  },

  /* ─── Sub-strand–scoped session ─────────────────────────────────────────── */

  selectTopic: async (subStrandId, subStrandLabel, strandLabel) => {
    const { subject, mode, activeSubStrandId } = get();

    // Already viewing this sub-strand — no-op
    if (subStrandId === activeSubStrandId) return;

    const title = cleanLabel(subStrandLabel);

    // Find existing open session or create a new one (backend deduplicates)
    let sessionId: string | null = null;
    let isNewSession = true;
    try {
      const session = await startSession({ mode, subject, subStrandId, subStrandLabel });
      sessionId = session.id;
      isNewSession = session.created !== false;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      set({
        activeStrandLabel: strandLabel,
        activeSubStrandId: subStrandId,
        activeSubStrandLabel: subStrandLabel,
        sessionId: null,
        messages: [
          {
            id: nextId(),
            role: 'assistant',
            content: `⚠️ Could not start session: ${msg}. Chat will work but history won't be saved.`,
            createdAt: Date.now(),
          },
        ],
        isStreaming: false,
        sessionStartedAt: new Date(),
        isEnded: false,
      });
      return;
    }

    // ── Existing session: restore prior messages (cache-first) ─────────────
    if (!isNewSession && sessionId) {
      const cached = messageCache.get(sessionId);
      if (cached && cached.length > 0) {
        set({
          activeStrandLabel: strandLabel,
          activeSubStrandId: subStrandId,
          activeSubStrandLabel: subStrandLabel,
          sessionId,
          messages: cached,
          isStreaming: false,
          sessionStartedAt: new Date(),
          isEnded: false,
        });
        return;
      }

      try {
        const dbMessages = await getSessionMessages(sessionId);
        if (dbMessages.length > 0) {
          const msgs = toChat(dbMessages);
          messageCache.set(sessionId, msgs);
          set({
            activeStrandLabel: strandLabel,
            activeSubStrandId: subStrandId,
            activeSubStrandLabel: subStrandLabel,
            sessionId,
            messages: msgs,
            isStreaming: false,
            sessionStartedAt: new Date(),
            isEnded: false,
          });
          return;
        }
      } catch {
        // Fall through — show welcome
      }
    }

    // The student initiates the real conversation by typing or clicking
    const firstName = useUserStore.getState().firstName;
    const nameGreet = firstName ? `${firstName}, l` : 'L';
    const welcomeMsg: ChatMessage = {
      id: nextId(),
      role: 'assistant',
      content: [
        `**${title}**`,
        '',
        `${nameGreet}et\u2019s work through this together. I\u2019ll guide you step by step \u2014 but the best learning happens when *you* ask questions.`,
        '',
        'Try:',
        '- **\u201cExplain this to me\u201d** \u2014 I\u2019ll break it down simply',
        '- **\u201cGive me practice questions\u201d** \u2014 hands-on learning',
        '- **\u201cQuiz me\u201d** \u2014 test your understanding',
        '',
        'What would you like to start with?',
      ].join('\n'),
      createdAt: Date.now(),
    };

    const welcomeMessages = [welcomeMsg];
    if (sessionId) messageCache.set(sessionId, welcomeMessages);
    set({
      activeStrandLabel: strandLabel,
      activeSubStrandId: subStrandId,
      activeSubStrandLabel: subStrandLabel,
      sessionId,
      messages: welcomeMessages,
      isStreaming: false,
      sessionStartedAt: new Date(),
      isEnded: false,
    });
  },

  sendMessage: async (text) => {
    const { subject, messages, activeStrandLabel, sessionId } = get();
    // Grade from shared user store — no duplication in this store
    const grade = useUserStore.getState().grade ?? 7;

    const userMsg: ChatMessage = {
      id: nextId(),
      role: 'user',
      content: text,
      createdAt: Date.now(),
    };

    const aiMsgId = nextId();
    const aiMsg: ChatMessage = {
      id: aiMsgId,
      role: 'assistant',
      content: '',
      createdAt: Date.now(),
    };

    set({ messages: [...messages, userMsg, aiMsg], isStreaming: true });

    const history = [...messages, userMsg]
      .slice(-10)
      .map((m) => ({ role: m.role, content: m.content }));

    const store = useTutoringStore;
    await streamRagAsk(
      {
        query: text,
        grade,
        subject,
        history: history.slice(0, -1),
        sessionId: sessionId ?? undefined,
        strandLabel: activeStrandLabel ?? undefined,
      },
      {
        onToken: (chunk) =>
          store.setState((s) => ({
            messages: s.messages.map((m) =>
              m.id === aiMsgId ? { ...m, content: m.content + chunk } : m,
            ),
          })),
        onError: (msg) =>
          store.setState((s) => ({
            messages: s.messages.map((m) => (m.id === aiMsgId ? { ...m, content: msg } : m)),
          })),
        onDone: () => {
          store.setState({ isStreaming: false });
          // Persist completed conversation into the cache
          const { messages: finalMsgs, sessionId: sid } = store.getState();
          if (sid) messageCache.set(sid, finalMsgs);
        },
      },
    );
  },

  clearChat: () => {
    set({
      messages: [],
      activeStrandLabel: null,
      activeSubStrandId: null,
      activeSubStrandLabel: null,
      sessionId: null,
    });
  },
}));
