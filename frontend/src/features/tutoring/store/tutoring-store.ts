/**
 * Manages:
 *   - Selected subject and sub-strand
 *   - Chat message history (per-session, DB-backed)
 *   - Loading/streaming state + abort support
 *
 * Session lifecycle:
 *   1. Student clicks a subject → selectSubject() resets to subject-level welcome.
 *   2. Student clicks a sub-strand → selectTopic() shows a local welcome message.
 *   3. Student sends first message → sendMessage() JIT-creates a DB session.
 *   4. Student clicks history item → restoreSession() loads messages from DB/cache.
 */

import { create } from 'zustand';

import type { ChatMessage } from '@/features/tutoring/types';
import { streamRagAsk } from '@/features/rag/api/rag-stream';
import {
  createSession,
  getSessionMessages,
  truncateMessages,
  type Session,
} from '@/lib/session-api';
import { useUserStore } from '@/stores/user-store';
import { queryClient } from '@/lib/query-provider';
import { sessionKeys } from '../hooks/use-sessions';

// ─── In-memory session message cache ─────────────────────────────────────────
const messageCache = new Map<string, ChatMessage[]>();

// ─── Active AbortController for streaming ────────────────────────────────────
let activeAbortController: AbortController | null = null;

interface TutoringState {
  subject: string;
  mode: 'deep_dive' | 'quickfire';
  activeStrandLabel: string | null;
  activeSubStrandId: string | null;
  activeSubStrandLabel: string | null;
  sessionId: string | null;

  messages: ChatMessage[];
  isStreaming: boolean;
  isLoadingSession: boolean;
  sessionStartedAt: Date;
  voiceMode: boolean;

  setMode: (mode: 'deep_dive' | 'quickfire') => void;
  setSessionId: (id: string | null) => void;
  toggleVoiceMode: () => void;
  restoreSession: (id: string) => Promise<void>;
  selectSubject: (subjectId: string) => void;
  selectTopic: (subStrandId: string, subStrandLabel: string, strandLabel: string) => void;
  sendMessage: (text: string) => Promise<void>;
  editAndResendMessage: (messageId: string, newText: string) => Promise<void>;
  stopStreaming: () => void;
}

let msgCounter = 0;
function nextId(): string {
  return `msg-${Date.now()}-${++msgCounter}`;
}

function cleanLabel(label: string): string {
  return label
    .replace(/\s*\(\d+\s+lessons?\)/i, '')
    .replace(/^\d+\.\d+\s+/, '')
    .trim();
}

function getInitialSubject(): string {
  try {
    return new URLSearchParams(window.location.search).get('subject') ?? 'mathematics';
  } catch {
    return 'mathematics';
  }
}

function getInitialMode(): 'deep_dive' | 'quickfire' {
  try {
    const raw = new URLSearchParams(window.location.search).get('mode');
    return raw === 'deep_dive' ? 'deep_dive' : 'quickfire';
  } catch {
    return 'quickfire';
  }
}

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

function getSessionFromCache(sessionId: string): Session | null {
  const sessions = queryClient.getQueryData<Session[]>(sessionKeys.all);
  return sessions?.find((s) => s.id === sessionId) ?? null;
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
  voiceMode: false,

  setMode: (mode) => set({ mode }),
  setSessionId: (id) => set({ sessionId: id }),
  toggleVoiceMode: () => set((state) => ({ voiceMode: !state.voiceMode })),

  /* ─── Stop streaming ──────────────────────────────────────────────────── */

  stopStreaming: () => {
    if (activeAbortController) {
      activeAbortController.abort();
      activeAbortController = null;
    }
    set({ isStreaming: false });
  },

  /* ─── Restore a session by ID (history click or page refresh) ─────────── */

  restoreSession: async (id: string) => {
    const { sessionId: currentId } = get();
    if (id === currentId) return;

    const meta = getSessionFromCache(id);
    const metaPatch: Partial<TutoringState> = {};
    if (meta) {
      metaPatch.subject = meta.subject;
      metaPatch.activeSubStrandId = meta.activeSubStrandId;
      metaPatch.activeSubStrandLabel = meta.activeSubStrandLabel;
    }

    const cached = messageCache.get(id);
    if (cached && cached.length > 0) {
      set({ ...metaPatch, sessionId: id, messages: cached, isLoadingSession: false });
      return;
    }

    set({ ...metaPatch, sessionId: id, messages: [], isLoadingSession: true });
    try {
      const dbMessages = await getSessionMessages(id);
      const msgs = dbMessages.length > 0 ? toChat(dbMessages) : [];
      if (msgs.length > 0) messageCache.set(id, msgs);
      set({ messages: msgs, isLoadingSession: false });
    } catch {
      set({ isLoadingSession: false });
    }
  },

  /* ─── Subject-level reset ─────────────────────────────────────────────── */

  selectSubject: (subjectId: string) => {
    set({
      subject: subjectId,
      activeStrandLabel: null,
      activeSubStrandId: null,
      activeSubStrandLabel: null,
      sessionId: null,
      messages: [],
      isLoadingSession: false,
      sessionStartedAt: new Date(),
    });
  },

  /* ─── Sub-strand topic selection ──────────────────────────────────────── */

  selectTopic: (subStrandId, subStrandLabel, strandLabel) => {
    const { activeSubStrandId } = get();
    if (subStrandId === activeSubStrandId) return;

    const title = cleanLabel(subStrandLabel);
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

    set({
      activeStrandLabel: strandLabel,
      activeSubStrandId: subStrandId,
      activeSubStrandLabel: subStrandLabel,
      sessionId: null,
      messages: [welcomeMsg],
      isStreaming: false,
      sessionStartedAt: new Date(),
    });
  },

  /* ─── Send message (JIT session creation + AbortController) ──────────── */

  sendMessage: async (text) => {
    const { subject, messages, activeStrandLabel, sessionId } = get();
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

    // JIT Session Creation
    let activeSessionId = sessionId;
    if (!activeSessionId) {
      try {
        const { activeSubStrandId, activeSubStrandLabel, mode } = get();
        const newSession = await createSession({
          mode,
          subject,
          subStrandId: activeSubStrandId ?? undefined,
          subStrandLabel: activeSubStrandLabel ?? undefined,
        });
        activeSessionId = newSession.id;
        set({ sessionId: activeSessionId });
        void queryClient.invalidateQueries({ queryKey: sessionKeys.all });
      } catch (err) {
        console.error('Failed to create session on first message', err);
      }
    }

    // Create AbortController for this stream
    const controller = new AbortController();
    activeAbortController = controller;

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
        sessionId: activeSessionId ?? undefined,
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
          activeAbortController = null;
          store.setState({ isStreaming: false });
          const { messages: finalMsgs, sessionId: sid } = store.getState();
          if (sid) {
            messageCache.set(sid, finalMsgs);
            // Refetch sessions after first exchange to get AI-generated title
            // Only need to invalidate once (after first 2 messages: user + assistant)
            if (finalMsgs.length === 2) {
              void queryClient.invalidateQueries({ queryKey: sessionKeys.all });
            }
          }
        },
      },
      controller.signal,
    );
  },

  /* ─── Edit and Resend Message (Branching) ──────────────────────────────── */

  editAndResendMessage: async (messageId: string, newText: string) => {
    const state = get();
    const { sessionId, messages, sendMessage, isStreaming } = state;

    if (isStreaming || !sessionId) return;

    // 1. Find the target message index
    const idx = messages.findIndex((m) => m.id === messageId);
    if (idx === -1) return;

    // 2. Clear subsequent DB messages
    try {
      await truncateMessages(sessionId, messageId);
    } catch (err) {
      console.error('Failed to truncate session messages', err);
      // We can optionally return here if it strictly fails, but we want to allow optimistic updates.
    }

    // 3. Truncate local state
    const truncated = messages.slice(0, idx);
    set({ messages: truncated });

    // 4. Send new text organically
    await sendMessage(newText);
  },
}));
