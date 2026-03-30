/**
 * Manages:
 *   - Selected subject and sub-strand
 *   - Chat message history (per-conversation, DB-backed)
 *   - Loading/streaming state + abort support
 *
 * Conversation lifecycle:
 *   1. Student clicks a subject → selectSubject() resets to subject-level welcome.
 *   2. Student clicks a sub-strand → selectTopic() shows a local welcome message.
 *   3. Student sends first message → sendMessage() JIT-creates a DB conversation.
 *   4. Student clicks history item → restoreConversation() loads messages from DB/cache.
 */

import { create } from 'zustand';

import type { ChatMessage } from '@/features/tutoring/types';
import { streamRagAsk } from '@/features/rag/api/rag-stream';
import { notifyError, toErrorMessage } from '@/lib/error-notifier';
import {
  createConversation,
  getConversationMessages,
  truncateConversationMessages,
  type Conversation,
  type ConversationMessage,
} from '@/lib/conversation-api';
import { useUserStore } from '@/stores/user-store';
import { queryClient } from '@/lib/query-provider';
import { conversationKeys } from '../hooks/use-conversations';
import {
  buildConversationCreationKey,
  isAbortLikeError,
  isActiveRequest,
  nextStreamRequestId,
} from './tutoring-store.helpers';

type RetrievalContextMode = 'general' | 'subject' | 'topic';
type RetrievalWideningLevel = 'exact_topic' | 'subject_grade' | 'grade_all_subjects' | 'none';

function getScopeBaseLabel(mode: RetrievalContextMode): string {
  if (mode === 'general') return 'General · Grade-wide';
  if (mode === 'subject') return 'Subject scoped';
  return 'Topic scoped';
}

function getScopeLabel(mode: RetrievalContextMode, widening?: RetrievalWideningLevel): string {
  if (!widening || widening === 'exact_topic') {
    return getScopeBaseLabel(mode);
  }
  if (widening === 'subject_grade') {
    return `${getScopeBaseLabel(mode)} · Subject-wide retrieval`;
  }
  if (widening === 'grade_all_subjects') {
    return `${getScopeBaseLabel(mode)} · Grade-wide retrieval`;
  }
  return `${getScopeBaseLabel(mode)} · Model fallback`;
}

interface TutoringState {
  subjectId: string;
  mode: 'deep_dive' | 'quickfire';
  contextEnabled: boolean;
  retrievalScopeLabel: string;
  activeTopicId: string | null;
  activeTopicLabel: string | null;
  activeStrandLabel: string | null;
  activeSubStrandId: string | null;
  activeSubStrandLabel: string | null;
  conversationId: string | null;

  messages: ChatMessage[];
  isStreaming: boolean;
  isLoadingConversation: boolean;
  conversationStartedAt: Date;
  voiceMode: boolean;
  activeStreamRequestId: string | null;
  restoreRequestVersion: number;
  messageCache: Record<string, ChatMessage[] | undefined>;
  pendingConversationCreationByKey: Record<string, Promise<string | null> | undefined>;
  streamControllersByRequestId: Record<string, AbortController | undefined>;

  setMode: (mode: 'deep_dive' | 'quickfire') => void;
  setContextEnabled: (enabled: boolean) => void;
  setConversationId: (id: string | null) => void;
  toggleVoiceMode: () => void;
  restoreConversation: (id: string) => Promise<void>;
  selectSubject: (subjectId: string) => void;
  selectTopic: (
    subStrandId: string,
    subStrandLabel: string,
    topicId: string | null,
    topicLabel: string | null,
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
    return raw === 'quickfire' ? 'quickfire' : 'deep_dive';
  } catch {
    return 'deep_dive';
  }
}

function toChat(dbMessages: ConversationMessage[]): ChatMessage[] {
  return dbMessages.map((m) => ({
    id: m.id,
    role: m.role,
    content: m.content,
    createdAt: m.createdAt, // ISO string, no conversion
    parsedContent: m.parsedContent,
  }));
}

function extractContextMetaFromMessages(dbMessages: ConversationMessage[]): {
  contextMode?: RetrievalContextMode;
  wideningLevel?: RetrievalWideningLevel;
} | null {
  for (let i = dbMessages.length - 1; i >= 0; i--) {
    const msg = dbMessages[i];
    if (!msg || msg.role !== 'assistant' || !msg.metadata) continue;

    try {
      const parsed = JSON.parse(msg.metadata) as {
        contextMode?: unknown;
        wideningLevel?: unknown;
      };

      const contextMode: RetrievalContextMode | undefined =
        parsed.contextMode === 'general' ||
        parsed.contextMode === 'subject' ||
        parsed.contextMode === 'topic'
          ? parsed.contextMode
          : undefined;

      const wideningLevel: RetrievalWideningLevel | undefined =
        parsed.wideningLevel === 'exact_topic' ||
        parsed.wideningLevel === 'subject_grade' ||
        parsed.wideningLevel === 'grade_all_subjects' ||
        parsed.wideningLevel === 'none'
          ? parsed.wideningLevel
          : undefined;

      return { contextMode, wideningLevel };
    } catch {
      continue;
    }
  }

  return null;
}

function getConversationFromCache(conversationId: string): Conversation | null {
  const conversations = queryClient.getQueryData<Conversation[]>(conversationKeys.all);
  return conversations?.find((c) => c.id === conversationId) ?? null;
}

function scheduleConversationTitleRefresh(): void {
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: conversationKeys.all });
  };

  // First call catches immediate conversation creation, delayed retries catch async AI auto-title writes.
  refresh();
  window.setTimeout(refresh, 1500);
  window.setTimeout(refresh, 4000);
}

function notifyTutoringWarning(error: unknown, source: string, fallbackMessage: string): void {
  if (isAbortLikeError(error)) return;

  const message = toErrorMessage(error, fallbackMessage);
  notifyError(message, {
    source,
    severity: 'warning',
    dedupeKey: `${source}:${message}`,
  });
}

export const useTutoringStore = create<TutoringState>((set, get) => ({
  subjectId: getInitialSubjectId(),
  mode: getInitialMode(),
  contextEnabled: false,
  retrievalScopeLabel: 'General · Grade-wide',
  activeTopicId: null,
  activeTopicLabel: null,
  activeStrandLabel: null,
  activeSubStrandId: null,
  activeSubStrandLabel: null,
  conversationId: null,

  messages: [],
  isStreaming: false,
  isLoadingConversation: false,
  conversationStartedAt: new Date(),
  voiceMode: false,
  activeStreamRequestId: null,
  restoreRequestVersion: 0,
  messageCache: {},
  pendingConversationCreationByKey: {},
  streamControllersByRequestId: {},

  setMode: (mode) => set({ mode }),
  setContextEnabled: (enabled) =>
    set((state) => ({
      contextEnabled: enabled,
      retrievalScopeLabel: getScopeLabel(
        enabled ? (state.activeTopicId ? 'topic' : 'subject') : 'general',
      ),
    })),
  setConversationId: (id) => set({ conversationId: id }),
  toggleVoiceMode: () => set((state) => ({ voiceMode: !state.voiceMode })),

  /* ─── Stop streaming ──────────────────────────────────────────────────── */

  stopStreaming: () => {
    const { activeStreamRequestId, streamControllersByRequestId } = get();
    if (!activeStreamRequestId) {
      set({ isStreaming: false, activeStreamRequestId: null });
      return;
    }

    const controller = streamControllersByRequestId[activeStreamRequestId];
    if (controller) {
      controller.abort();
    }

    set((state) => ({
      isStreaming: false,
      activeStreamRequestId: null,
      streamControllersByRequestId: {
        ...state.streamControllersByRequestId,
        [activeStreamRequestId]: undefined,
      },
    }));
  },

  /* ─── Restore a conversation by ID (history click or page refresh) ────── */

  restoreConversation: async (id: string) => {
    const requestVersion = get().restoreRequestVersion + 1;
    set({ restoreRequestVersion: requestVersion });
    const { conversationId: currentId } = get();
    if (id === currentId) return;

    const meta = getConversationFromCache(id);
    const metaPatch: Partial<TutoringState> = {};
    if (meta) {
      metaPatch.subjectId = meta.subjectId;
      metaPatch.activeTopicId = meta.topicId;
      metaPatch.activeSubStrandId = meta.topicId;
      metaPatch.activeTopicLabel = null;
      metaPatch.activeStrandLabel = null;
      metaPatch.activeSubStrandLabel = null;
      const inferredMode: RetrievalContextMode = meta.topicId ? 'topic' : 'subject';
      metaPatch.contextEnabled = true;
      metaPatch.retrievalScopeLabel = getScopeLabel(inferredMode);
    }

    const cached = get().messageCache[id];
    if (cached && cached.length > 0) {
      if (requestVersion !== get().restoreRequestVersion) return;
      set({ ...metaPatch, conversationId: id, messages: cached, isLoadingConversation: false });
      return;
    }

    set({ ...metaPatch, conversationId: id, messages: [], isLoadingConversation: true });
    try {
      const dbMessages = await getConversationMessages(id);
      if (requestVersion !== get().restoreRequestVersion) return;

      const msgs = dbMessages.length > 0 ? toChat(dbMessages) : [];
      const contextMeta = extractContextMetaFromMessages(dbMessages);
      const restoredMode: RetrievalContextMode =
        contextMeta?.contextMode ?? (metaPatch.activeTopicId ? 'topic' : 'subject');
      const restoredContextEnabled = restoredMode !== 'general';

      if (msgs.length > 0) {
        set((state) => ({
          messageCache: {
            ...state.messageCache,
            [id]: msgs,
          },
        }));
      }
      set({
        ...metaPatch,
        conversationId: id,
        messages: msgs,
        isLoadingConversation: false,
        contextEnabled: restoredContextEnabled,
        retrievalScopeLabel: getScopeLabel(restoredMode, contextMeta?.wideningLevel),
      });
    } catch (err) {
      if (requestVersion !== get().restoreRequestVersion) return;
      notifyTutoringWarning(
        err,
        'tutoring:restoreConversation',
        'Failed to load this conversation. Please try again.',
      );
      set({ isLoadingConversation: false });
    }
  },

  /* ─── Subject-level reset ─────────────────────────────────────────────── */

  selectSubject: (subjectId: string) => {
    set((state) => ({
      subjectId,
      contextEnabled: state.contextEnabled,
      retrievalScopeLabel: getScopeLabel(state.contextEnabled ? 'subject' : 'general'),
      activeTopicId: null,
      activeTopicLabel: null,
      activeStrandLabel: null,
      activeSubStrandId: null,
      activeSubStrandLabel: null,
      conversationId: null,
      messages: [],
      isLoadingConversation: false,
      conversationStartedAt: new Date(),
    }));
  },

  /* ─── Topic selection for new-conversation entrance setup ────────────── */

  selectTopic: (subStrandId, subStrandLabel, topicId, topicLabel, forceReset = false) => {
    const { activeSubStrandId, activeTopicId, contextEnabled } = get();
    if (subStrandId === activeSubStrandId && topicId === activeTopicId && !forceReset) return;

    set({
      activeTopicId: topicId,
      activeTopicLabel: topicLabel,
      activeStrandLabel: topicLabel,
      activeSubStrandId: subStrandId || null,
      activeSubStrandLabel: subStrandLabel || null,
      retrievalScopeLabel: getScopeLabel(
        contextEnabled ? (topicId ? 'topic' : 'subject') : 'general',
      ),
      conversationId: null,
      messages: [],
      isStreaming: false,
      conversationStartedAt: new Date(),
    });
  },

  /* ─── Send message (JIT conversation creation + AbortController) ─────── */

  sendMessage: async (text) => {
    if (get().isStreaming) return;

    const requestId = nextStreamRequestId();

    const { subjectId, activeTopicId, contextEnabled, messages, conversationId } = get();
    const grade = useUserStore.getState().grade ?? 7;

    if (!subjectId) {
      return;
    }

    const contextMode: 'general' | 'subject' | 'topic' = !contextEnabled
      ? 'general'
      : activeTopicId
        ? 'topic'
        : 'subject';

    set({ retrievalScopeLabel: getScopeLabel(contextMode) });

    const nowIso = new Date().toISOString();
    const userMsg: ChatMessage = {
      id: nextId(),
      role: 'user',
      content: text,
      createdAt: nowIso,
    };

    const aiMsgId = nextId();
    const aiMsg: ChatMessage = {
      id: aiMsgId,
      role: 'assistant',
      content: '',
      createdAt: nowIso,
    };

    // JIT conversation creation (de-duplicated for rapid multi-submit)
    let activeConversationId = conversationId;
    if (!activeConversationId) {
      try {
        const { mode } = get();
        const createKey = buildConversationCreationKey(mode, subjectId, activeTopicId);
        const pendingByKey = get().pendingConversationCreationByKey;

        if (!pendingByKey[createKey]) {
          const { mode } = get();
          const conversationSeedTitle =
            contextMode === 'general'
              ? 'General Tutoring'
              : contextMode === 'subject'
                ? 'Subject Tutoring'
                : undefined;

          const pendingCreatePromise = createConversation({
            mode,
            subjectId,
            ...(contextMode === 'topic' && activeTopicId ? { topicId: activeTopicId } : {}),
            ...(conversationSeedTitle ? { title: conversationSeedTitle } : {}),
          })
            .then((conversation) => conversation.id)
            .catch((err) => {
              notifyTutoringWarning(
                err,
                'tutoring:createConversation',
                'Failed to start a new conversation. Please try again.',
              );
              return null;
            });

          set((state) => ({
            pendingConversationCreationByKey: {
              ...state.pendingConversationCreationByKey,
              [createKey]: pendingCreatePromise,
            },
          }));
        }

        const pendingCreate = get().pendingConversationCreationByKey[createKey];
        activeConversationId = pendingCreate ? await pendingCreate : null;
        set((state) => ({
          pendingConversationCreationByKey: {
            ...state.pendingConversationCreationByKey,
            [createKey]: undefined,
          },
        }));
        set({ conversationId: activeConversationId });
        void queryClient.invalidateQueries({ queryKey: conversationKeys.all });
      } catch (err) {
        notifyTutoringWarning(
          err,
          'tutoring:createConversation',
          'Failed to start a new conversation. Please try again.',
        );
        activeConversationId = null;
      }
    }

    // Create AbortController for this stream
    const controller = new AbortController();

    set((state) => ({
      messages: [...state.messages, userMsg, aiMsg],
      isStreaming: true,
      activeStreamRequestId: requestId,
      streamControllersByRequestId: {
        ...state.streamControllersByRequestId,
        [requestId]: controller,
      },
    }));

    const history = [...messages, userMsg]
      .slice(-10)
      .map((m) => ({ role: m.role, content: m.content }));

    const store = useTutoringStore;
    await streamRagAsk(
      {
        query: text,
        grade,
        mode: get().mode,
        contextMode,
        ...(contextMode === 'general' ? {} : { subjectId }),
        ...(contextMode === 'topic' && activeTopicId ? { topicId: activeTopicId } : {}),
        history: history.slice(0, -1),
        conversationId: activeConversationId ?? undefined,
      },
      {
        onMeta: (meta) => {
          if (!isActiveRequest(store.getState().activeStreamRequestId, requestId)) return;
          store.setState({
            retrievalScopeLabel: getScopeLabel(meta.contextMode, meta.wideningLevel),
          });
        },
        onToken: (chunk) => {
          if (!isActiveRequest(store.getState().activeStreamRequestId, requestId)) return;
          store.setState((s) => ({
            messages: s.messages.map((m) =>
              m.id === aiMsgId ? { ...m, content: m.content + chunk } : m,
            ),
          }));
        },
        onError: (msg) => {
          if (!isActiveRequest(store.getState().activeStreamRequestId, requestId)) return;
          store.setState((s) => ({
            messages: s.messages.map((m) => (m.id === aiMsgId ? { ...m, content: msg } : m)),
          }));
        },
        onDone: () => {
          if (!isActiveRequest(store.getState().activeStreamRequestId, requestId)) {
            store.setState((state) => ({
              streamControllersByRequestId: {
                ...state.streamControllersByRequestId,
                [requestId]: undefined,
              },
            }));
            return;
          }
          store.setState((state) => ({
            isStreaming: false,
            activeStreamRequestId: null,
            streamControllersByRequestId: {
              ...state.streamControllersByRequestId,
              [requestId]: undefined,
            },
          }));
          const { messages: finalMsgs, conversationId: cid } = store.getState();
          if (cid) {
            store.setState((state) => ({
              messageCache: {
                ...state.messageCache,
                [cid]: finalMsgs,
              },
            }));
            // Refetch conversations after first exchange to get AI-generated title
            // Only need to invalidate once (after first 2 messages: user + assistant)
            if (finalMsgs.length === 2) {
              scheduleConversationTitleRefresh();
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
    const { conversationId, messages, sendMessage, isStreaming } = state;

    if (isStreaming || !conversationId) return;

    // 1. Find the target message index
    const idx = messages.findIndex((m) => m.id === messageId);
    if (idx === -1) return;

    // 2. Clear subsequent DB messages only when the message id is a persisted UUID.
    if (isUuid(messageId)) {
      try {
        await truncateConversationMessages(conversationId, messageId);
      } catch (err) {
        notifyTutoringWarning(
          err,
          'tutoring:truncateConversation',
          'Could not update conversation history on the server. Continuing locally.',
        );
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
