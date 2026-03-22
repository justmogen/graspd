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
  subjectId: string;
  mode: 'deep_dive' | 'quickfire';
  contextEnabled: boolean;
  activeTopicId: string | null;
  activeTopicLabel: string | null;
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
  setContextEnabled: (enabled: boolean) => void;
  setSessionId: (id: string | null) => void;
  toggleVoiceMode: () => void;
  restoreSession: (id: string) => Promise<void>;
  selectSubject: (subjectId: string) => void;
  selectTopic: (
    subStrandId: string,
    subStrandLabel: string,
    topicId: string,
    topicLabel: string,
    forceReset?: boolean,
  ) => void;
  sendMessage: (text: string) => Promise<void>;
  editAndResendMessage: (messageId: string, newText: string) => Promise<void>;
  stopStreaming: () => void;
}

let msgCounter = 0;
function nextId(): string {
  return `msg-${Date.now()}-${++msgCounter}`;
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function getInitialSubjectId(): string {
  try {
    return new URLSearchParams(window.location.search).get('subject') ?? '';
  } catch {
    return '';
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
  subjectId: getInitialSubjectId(),
  mode: getInitialMode(),
  contextEnabled: true,
  activeTopicId: null,
  activeTopicLabel: null,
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
  setContextEnabled: (enabled) => set({ contextEnabled: enabled }),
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
      metaPatch.subjectId = meta.subjectId;
      metaPatch.activeTopicId = meta.topicId;
      metaPatch.activeSubStrandId = meta.subtopicId ?? meta.topicId;
      metaPatch.activeTopicLabel = null;
      metaPatch.activeStrandLabel = null;
      metaPatch.activeSubStrandLabel = null;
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
      subjectId,
      activeTopicId: null,
      activeTopicLabel: null,
      activeStrandLabel: null,
      activeSubStrandId: null,
      activeSubStrandLabel: null,
      sessionId: null,
      messages: [],
      isLoadingSession: false,
      sessionStartedAt: new Date(),
    });
  },

  /* ─── Topic selection for new-session entrance setup ─────────────────── */

  selectTopic: (subStrandId, subStrandLabel, topicId, topicLabel, forceReset = false) => {
    const { activeSubStrandId } = get();
    if (subStrandId === activeSubStrandId && !forceReset) return;

    set({
      activeTopicId: topicId,
      activeTopicLabel: topicLabel,
      activeStrandLabel: topicLabel,
      activeSubStrandId: subStrandId,
      activeSubStrandLabel: subStrandLabel,
      sessionId: null,
      messages: [],
      isStreaming: false,
      sessionStartedAt: new Date(),
    });
  },

  /* ─── Send message (JIT session creation + AbortController) ──────────── */

  sendMessage: async (text) => {
    const { subjectId, activeTopicId, contextEnabled, messages, sessionId } = get();
    const grade = useUserStore.getState().grade ?? 7;

    if (!subjectId || !activeTopicId) {
      return;
    }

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
        const { mode } = get();
        const newSession = await createSession({
          mode,
          subjectId,
          topicId: activeTopicId,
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
        subjectId,
        topicId: contextEnabled ? activeTopicId : undefined,
        history: history.slice(0, -1),
        sessionId: activeSessionId ?? undefined,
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

    // 2. Clear subsequent DB messages only when the message id is a persisted UUID.
    if (isUuid(messageId)) {
      try {
        await truncateMessages(sessionId, messageId);
      } catch (err) {
        console.error('Failed to truncate session messages', err);
        // Continue with optimistic local branch even if backend truncation fails.
      }
    }

    // 3. Truncate local state
    const truncated = messages.slice(0, idx);
    set({ messages: truncated });

    // 4. Send new text organically
    await sendMessage(newText);
  },
}));
