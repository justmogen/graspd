/**
 * tutoring-store.ts — Zustand store for tutoring session state.
 *
 * Manages:
 *   - Selected grade, subject, and sub-strand
 *   - Chat message history
 *   - Loading/streaming state
 *
 * The store is the single source of truth for the tutoring page.
 * TanStack Query handles server data (topics); Zustand handles
 * client-side UI + chat state.
 */

import { create } from 'zustand';

import type { ChatMessage } from '@/features/tutoring/types';
import { apiStream } from '@/lib/api-client';
import { createSession, updateSessionTopic } from '@/lib/session-api';

interface TutoringState {
  // Session config
  grade: number;
  subject: string;
  activeStrandLabel: string | null;
  activeSubStrandId: string | null;
  activeSubStrandLabel: string | null;
  sessionId: string | null;
  setSessionId: (id: string | null) => void;

  // Chat
  messages: ChatMessage[];
  isStreaming: boolean;

  // Actions
  setGrade: (grade: number) => void;
  setSubject: (subject: string) => void;
  selectTopic: (subStrandId: string, subStrandLabel: string, strandLabel: string) => Promise<void>;
  sendMessage: (text: string) => Promise<void>;
  clearChat: () => void;
}

let msgCounter = 0;
function nextId(): string {
  return `msg-${Date.now()}-${++msgCounter}`;
}

/** localStorage key scoped to a specific subject (unauthenticated fallback). */
function anonHistoryKey(subject: string): string {
  return `graspd-anon-history-${subject}`;
}

function loadAnonHistory(subject: string): ChatMessage[] {
  try {
    const data = localStorage.getItem(anonHistoryKey(subject));
    return data ? (JSON.parse(data) as ChatMessage[]) : [];
  } catch {
    return [];
  }
}

export const useTutoringStore = create<TutoringState>((set, get) => ({
  // Defaults
  grade: 7,
  // On a full-page reload the URL already has the correct subject param.
  // Initialising from it prevents the subject-sync effect in TutoringPage
  // from calling setSubject() which would clear the messages array and
  // immediately overwrite localStorage with [].
  subject: ((): string => {
    try {
      const s = new URLSearchParams(window.location.search).get('subject');
      return s ?? 'mathematics';
    } catch {
      return 'mathematics';
    }
  })(),
  activeStrandLabel: null,
  activeSubStrandId: null,
  activeSubStrandLabel: null,
  sessionId: null,
  setSessionId: (id) => set({ sessionId: id }),

  // try to rehydrate anonymous chat if we don't already have a session
  messages: loadAnonHistory(
    ((): string => {
      try {
        return new URLSearchParams(window.location.search).get('subject') ?? 'mathematics';
      } catch {
        return 'mathematics';
      }
    })(),
  ),
  isStreaming: false,

  setGrade: (grade) => set({ grade }),
  setSubject: (subject) => {
    // Save the current subject's messages before switching so we can restore
    // them if the user comes back. Only save when there is no sessionId
    // (unauthenticated / local-only flow).
    const { subject: prevSubject, messages: prevMessages, sessionId } = get();
    if (!sessionId && prevMessages.length > 0) {
      try {
        localStorage.setItem(anonHistoryKey(prevSubject), JSON.stringify(prevMessages));
      } catch {
        /* ignore quota errors */
      }
    }
    // Load existing history for the new subject.
    const restoredMessages = !sessionId ? loadAnonHistory(subject) : [];
    set({
      subject,
      activeStrandLabel: null,
      activeSubStrandId: null,
      activeSubStrandLabel: null,
      messages: restoredMessages,
    });
  },

  selectTopic: async (subStrandId, subStrandLabel, strandLabel) => {
    const { grade, subject } = get();

    // Each sub-strand click creates its own session so history is persisted
    // and scoped per topic. Title is set to the sub-strand label so the
    // session list (future feature) will read naturally.
    let newSessionId: string | null = null;
    try {
      const session = await createSession({
        mode: 'quickfire',
        subject,
        title: subStrandLabel.replace(/\s*\(\d+\s+lessons?\)/i, '').trim(),
      });
      newSessionId = session.id;
      // Persist sub-strand metadata to the session row
      void updateSessionTopic(session.id, subStrandId, subStrandLabel).catch(console.error);
    } catch (err) {
      console.error('[tutoring] session creation failed:', err);
    }

    // Seed message that kicks off the Socratic tutoring for this topic
    const seedMsg: ChatMessage = {
      id: nextId(),
      role: 'user',
      content: `Help me understand ${subStrandLabel.replace(/\s*\(\d+\s+lessons?\)/i, '').trim()}`,
      createdAt: Date.now(),
    };

    // Set state (including sessionId) BEFORE calling streamAIResponse so that
    // getState().sessionId is correct when the stream starts.
    set({
      activeStrandLabel: strandLabel,
      activeSubStrandId: subStrandId,
      activeSubStrandLabel: subStrandLabel,
      sessionId: newSessionId,
      messages: [seedMsg],
      isStreaming: true,
    });

    void streamAIResponse(grade, subject, seedMsg.content, [], strandLabel);
  },

  sendMessage: async (text) => {
    const { grade, subject, messages, activeStrandLabel } = get();

    const userMsg: ChatMessage = {
      id: nextId(),
      role: 'user',
      content: text,
      createdAt: Date.now(),
    };

    set({ messages: [...messages, userMsg], isStreaming: true });

    // Build history from existing messages (last 10)
    const history = [...messages, userMsg]
      .slice(-10)
      .map((m) => ({ role: m.role, content: m.content }));

    await streamAIResponse(grade, subject, text, history.slice(0, -1), activeStrandLabel);
  },

  clearChat: () => {
    const { subject } = useTutoringStore.getState();
    set({
      messages: [],
      activeStrandLabel: null,
      activeSubStrandId: null,
      activeSubStrandLabel: null,
    });
    localStorage.removeItem(anonHistoryKey(subject));
  },
}));

// Persist anonymous conversation to localStorage so the user still sees their
// chat history after a plain refresh (no sessionId in the URL).
// We only WRITE here — deletion is handled by TutoringPage after the
// server-side history is confirmed loaded, so we never accidentally discard
// messages before we know the DB has them.
useTutoringStore.subscribe((state) => {
  if (!state.sessionId) {
    try {
      localStorage.setItem(anonHistoryKey(state.subject), JSON.stringify(state.messages));
    } catch {
      // ignore quota errors
    }
  }
});

/**
 * Calls POST /api/rag/ask with streaming and appends tokens
 * to an assistant message in real-time.
 */
async function streamAIResponse(
  grade: number,
  subject: string,
  query: string,
  history: { role: 'user' | 'assistant'; content: string }[],
  strandLabel: string | null = null,
) {
  const store = useTutoringStore;
  const { sessionId } = useTutoringStore.getState();

  // Create an empty assistant message to stream into
  const aiMsgId = nextId();
  const aiMsg: ChatMessage = {
    id: aiMsgId,
    role: 'assistant',
    content: '',
    createdAt: Date.now(),
  };

  store.setState((state) => ({
    messages: [...state.messages, aiMsg],
  }));

  try {
    const stream = apiStream(
      '/rag/ask',
      {
        query,
        grade,
        subject,
        history,
        sessionId: sessionId ?? undefined,
        strandLabel: strandLabel ?? undefined,
      },
      // inspect response headers; backend may lazily return a session id
      (headers: Headers) => {
        const sid = headers.get('X-Graspd-Session-Id');
        if (sid) {
          // Update the store. TutoringPage’s currentSessionId effect will
          // navigate to the new URL via TanStack Router — don’t call
          // window.history.replaceState here as it bypasses the router.
          useTutoringStore.setState({ sessionId: sid });
        }
      },
    );

    for await (const chunk of stream) {
      store.setState((state) => ({
        messages: state.messages.map((m) =>
          m.id === aiMsgId ? { ...m, content: m.content + chunk } : m,
        ),
      }));
    }
  } catch (err) {
    console.error('[tutoring] streaming error:', err);

    // Show error message in chat
    store.setState((state) => ({
      messages: state.messages.map((m) =>
        m.id === aiMsgId ? { ...m, content: 'Sorry, something went wrong. Please try again.' } : m,
      ),
    }));
  } finally {
    store.setState({ isStreaming: false });
  }
}
