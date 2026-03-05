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

interface TutoringState {
  // Session config
  grade: number;
  subject: string;
  activeSubStrandId: string | null;
  activeSubStrandLabel: string | null;

  // Chat
  messages: ChatMessage[];
  isStreaming: boolean;

  // Actions
  setGrade: (grade: number) => void;
  setSubject: (subject: string) => void;
  selectTopic: (subStrandId: string, subStrandLabel: string) => void;
  sendMessage: (text: string) => Promise<void>;
  clearChat: () => void;
}

let msgCounter = 0;
function nextId(): string {
  return `msg-${Date.now()}-${++msgCounter}`;
}

export const useTutoringStore = create<TutoringState>((set, get) => ({
  // Defaults
  grade: 7,
  subject: 'mathematics',
  activeSubStrandId: null,
  activeSubStrandLabel: null,

  messages: [],
  isStreaming: false,

  setGrade: (grade) => set({ grade }),
  setSubject: (subject) =>
    set({ subject, activeSubStrandId: null, activeSubStrandLabel: null, messages: [] }),

  selectTopic: (subStrandId, subStrandLabel) => {
    const { grade, subject } = get();

    // Seed with a user message requesting help on this topic
    const seedMsg: ChatMessage = {
      id: nextId(),
      role: 'user',
      content: `Help me understand ${subStrandLabel}`,
      createdAt: Date.now(),
    };

    set({
      activeSubStrandId: subStrandId,
      activeSubStrandLabel: subStrandLabel,
      messages: [seedMsg],
      isStreaming: true,
    });

    // Immediately call the /ask endpoint for the seed message
    void streamAIResponse(grade, subject, seedMsg.content, []);
  },

  sendMessage: async (text) => {
    const { grade, subject, messages } = get();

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

    await streamAIResponse(grade, subject, text, history.slice(0, -1));
  },

  clearChat: () => set({ messages: [], activeSubStrandId: null, activeSubStrandLabel: null }),
}));

/**
 * Calls POST /api/rag/ask with streaming and appends tokens
 * to an assistant message in real-time.
 */
async function streamAIResponse(
  grade: number,
  subject: string,
  query: string,
  history: { role: 'user' | 'assistant'; content: string }[],
) {
  const store = useTutoringStore;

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
    const stream = apiStream('/rag/ask', { query, grade, subject, history });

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
