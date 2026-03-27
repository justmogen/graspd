import { useState, useEffect, useMemo, useRef } from 'react';
import { useSearch, useNavigate } from '@tanstack/react-router';
import { Menu as MenuIcon, X as CloseIcon } from 'lucide-react';
import { useShallow } from 'zustand/shallow';

import { useTutoringStore } from './store/tutoring-store';
import { useUserStore } from '@/stores/user-store';
import { SUBJECTS } from './types';
import { cn } from '@/lib/cn';
import { startLearningAnalytics } from '@/lib/learning-analytics';
import { AppNavRail } from '@/components/shared/app-nav-rail';
import { MobileNavOrb } from '@/components/shared/mobile-nav-orb';
import { useTaxonomy } from './hooks/use-taxonomy';
import { useConversations } from './hooks/use-conversations';

import { ChatPanel } from './components/chat-panel';
import { ConversationHistoryPanel } from './components/conversation-history-panel';
import { VoiceAmbientHud } from './components/voice-ambient/voice-ambient-hud';

type TaxonomySubject = {
  id: string;
  slug: string;
  name: string;
  sortOrder: number;
  topics: Array<{
    id: string;
    name: string;
    sortOrder: number;
    isActive: boolean;
  }>;
};

function isTaxonomySubject(value: unknown): value is TaxonomySubject {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.slug === 'string' &&
    typeof candidate.name === 'string' &&
    Array.isArray(candidate.topics)
  );
}

export default function TutoringPage() {
  const {
    subjectId,
    activeTopicId,
    activeTopicLabel,
    activeSubStrandId,
    activeSubStrandLabel,
    contextEnabled,
    messages,
    isStreaming,
    isLoadingConversation,
    voiceMode,
    setMode,
    toggleVoiceMode,
    restoreConversation,
    selectSubject,
    selectTopic,
    setContextEnabled,
    sendMessage,
    editAndResendMessage,
    stopStreaming,
    conversationId: storeConversationId,
  } = useTutoringStore(
    useShallow((s) => ({
      subjectId: s.subjectId,
      activeTopicId: s.activeTopicId,
      activeTopicLabel: s.activeTopicLabel,
      activeSubStrandId: s.activeSubStrandId,
      activeSubStrandLabel: s.activeSubStrandLabel,
      contextEnabled: s.contextEnabled,
      messages: s.messages,
      isStreaming: s.isStreaming,
      isLoadingConversation: s.isLoadingConversation,
      voiceMode: s.voiceMode,
      setMode: s.setMode,
      toggleVoiceMode: s.toggleVoiceMode,
      restoreConversation: s.restoreConversation,
      selectSubject: s.selectSubject,
      selectTopic: s.selectTopic,
      setContextEnabled: s.setContextEnabled,
      sendMessage: s.sendMessage,
      editAndResendMessage: s.editAndResendMessage,
      stopStreaming: s.stopStreaming,
      conversationId: s.conversationId,
    })),
  );

  const {
    conversationId: urlConversationId = null,
    subject: subjectParam,
    mode: modeParam,
  } = useSearch({
    from: '/tutoring/',
  });

  const navigate = useNavigate();
  const grade = useUserStore((s) => s.grade ?? 7);
  const studentName = useUserStore((s) => s.firstName);
  const taxonomyData = useTaxonomy(grade).data as unknown;
  const subjects = useMemo<TaxonomySubject[]>(() => {
    const rawSubjects =
      taxonomyData && typeof taxonomyData === 'object'
        ? (taxonomyData as { subjects?: unknown }).subjects
        : undefined;
    if (!Array.isArray(rawSubjects)) return [];
    return rawSubjects.filter(isTaxonomySubject);
  }, [taxonomyData]);

  // Mobile history drawer state
  const [historyDrawerOpen, setHistoryDrawerOpen] = useState(false);

  useEffect(() => {
    const stop = startLearningAnalytics({
      getConversationId: () => useTutoringStore.getState().conversationId,
      getSubjectId: () => useTutoringStore.getState().subjectId,
      getGrade: () => useUserStore.getState().grade ?? null,
    });

    return () => {
      stop();
    };
  }, []);

  // ── Effect 1: URL conversationId → restore conversation ───────────────
  const prevUrlConversationRef = useRef<string | null>(null);
  useEffect(() => {
    if (urlConversationId && urlConversationId !== prevUrlConversationRef.current) {
      prevUrlConversationRef.current = urlConversationId;
      void restoreConversation(urlConversationId);
    } else if (!urlConversationId && prevUrlConversationRef.current) {
      prevUrlConversationRef.current = null;
    }
  }, [urlConversationId, restoreConversation]);

  // ── Effect 2: Store conversationId → URL sync ──────────────────────────
  useEffect(() => {
    if (!storeConversationId) return;
    if (storeConversationId === urlConversationId) return;
    prevUrlConversationRef.current = storeConversationId;
    void navigate({
      to: '/tutoring',
      search: { conversationId: storeConversationId, subject: subjectId },
    });
  }, [storeConversationId, urlConversationId, navigate, subjectId]);

  // ── Effect 3: URL mode → store ─────────────────────────────────────────
  useEffect(() => {
    if (modeParam === 'deep_dive' || modeParam === 'quickfire') {
      setMode(modeParam);
    }
  }, [modeParam, setMode]);

  const normalizedUrlSubjectId =
    subjectParam && subjects.length > 0
      ? (subjects.find((s) => s.id === subjectParam)?.id ??
        subjects.find((s) => s.slug === subjectParam)?.id ??
        null)
      : null;

  useEffect(() => {
    if (!subjectParam || !normalizedUrlSubjectId) return;
    if (subjectParam === normalizedUrlSubjectId) return;

    void navigate({
      to: '/tutoring',
      search: {
        subject: normalizedUrlSubjectId,
        mode: modeParam,
        conversationId: urlConversationId ?? undefined,
      },
      replace: true,
    });
  }, [subjectParam, normalizedUrlSubjectId, modeParam, urlConversationId, navigate]);

  // ── Init ───────────────────────────────────────────────────────────────
  const didInitRef = useRef(false);
  useEffect(() => {
    if (didInitRef.current || subjects.length === 0) return;
    didInitRef.current = true;
    if (!urlConversationId) {
      selectSubject(normalizedUrlSubjectId ?? subjects[0].id);
    }
  }, [urlConversationId, normalizedUrlSubjectId, subjects, selectSubject]);

  // ── Derived ────────────────────────────────────────────────────────────
  const { data: conversations } = useConversations();

  const activeSubjectId = normalizedUrlSubjectId ?? subjectId;
  const activeSubject = subjects.find((s) => s.id === activeSubjectId);

  const resolvedTopicLabel = useMemo(() => {
    if (!activeTopicId) return null;
    for (const subject of subjects) {
      const matchedTopic = subject.topics.find((topic) => topic.id === activeTopicId);
      if (matchedTopic) return matchedTopic.name;
    }
    return null;
  }, [subjects, activeTopicId]);

  const effectiveTopicLabel = activeTopicLabel ?? resolvedTopicLabel;

  const subjectLabel =
    activeSubject?.name ?? SUBJECTS.find((s) => s.id === activeSubject?.slug)?.label ?? 'Tutoring';

  const currentConversation = conversations?.find((c) => c.id === storeConversationId);
  const headerTitle = currentConversation?.title ?? subjectLabel;
  const headerContext = effectiveTopicLabel ?? activeSubStrandLabel ?? null;

  const canStartChat = Boolean(activeSubjectId);
  const isStartedChat = messages.length > 0 || isLoadingConversation;

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <AppNavRail active="tutoring" className="hidden lg:flex" />
      <MobileNavOrb active="tutoring" className={cn(historyDrawerOpen && 'hidden')} />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="flex min-h-0 flex-1 overflow-hidden">
          <main className="min-w-0 flex flex-col flex-1 overflow-hidden relative">
            {/* Unified Top Header for Chat Area */}
            <header
              className={cn(
                'chat-header-glass relative z-20 flex shrink-0 items-center px-4 py-3 transition-all duration-300 sm:py-4 lg:px-6',
                isStartedChat
                  ? 'bg-linear-to-b from-surface/92 to-surface/70 backdrop-blur-xl'
                  : 'pointer-events-none absolute top-0 left-0 right-0 bg-transparent',
              )}
            >
              <button
                type="button"
                onClick={() => setHistoryDrawerOpen((prev) => !prev)}
                className={cn(
                  'pointer-events-auto inline-flex h-9 w-9 items-center justify-center rounded-xl transition-colors lg:hidden',
                  isStartedChat
                    ? 'bg-surface/75 text-foreground shadow-soft hover:bg-raised'
                    : 'border border-border/30 bg-surface/50 text-foreground shadow-sm backdrop-blur-md hover:bg-surface/80',
                )}
                aria-label={historyDrawerOpen ? 'Close history' : 'Open history'}
                aria-expanded={historyDrawerOpen}
              >
                {historyDrawerOpen ? (
                  <CloseIcon className="h-4 w-4" />
                ) : (
                  <MenuIcon className="h-4 w-4" />
                )}
              </button>

              {isStartedChat && (
                <div className="pointer-events-none absolute inset-0 mx-14 flex flex-1 items-center justify-center lg:mx-6">
                  <div className="pointer-events-auto flex max-w-full items-center gap-2 rounded-pill bg-glass-heavy/95 px-4 py-1.5 shadow-soft ring-1 ring-border/40">
                    <h2 className="font-display truncate text-sm font-semibold tracking-tight text-foreground sm:text-[15px]">
                      {headerTitle}
                    </h2>
                    {headerContext && (
                      <span className="hidden rounded-pill bg-primary-muted px-2.5 py-0.5 text-[11px] font-medium text-primary sm:inline-flex">
                        {headerContext}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </header>

            <ChatPanel
              messages={messages}
              isStreaming={isStreaming}
              isLoadingConversation={isLoadingConversation}
              voiceMode={voiceMode}
              onVoiceModeToggle={toggleVoiceMode}
              onSend={(text) => {
                void sendMessage(text);
              }}
              onEdit={(id, text) => {
                void editAndResendMessage(id, text);
              }}
              onStop={stopStreaming}
              subjectLabel={subjectLabel}
              contextEnabled={contextEnabled}
              canStartChat={canStartChat}
              studentName={studentName}
              subjects={subjects}
              subjectId={activeSubjectId}
              activeTopicId={activeTopicId}
              activeTopicLabel={effectiveTopicLabel}
              activeSubStrandId={activeSubStrandId}
              onSelectSubject={(nextSubjectId) => {
                selectSubject(nextSubjectId);
                void navigate({
                  to: '/tutoring',
                  search: {
                    subject: nextSubjectId,
                    mode: modeParam,
                  },
                });
              }}
              onSelectTopic={(subStrandId, subStrandLabel, topicId, topicLabel) => {
                void selectTopic(subStrandId, subStrandLabel, topicId, topicLabel, true);
              }}
              onToggleContext={() => setContextEnabled(!contextEnabled)}
            />
          </main>

          <ConversationHistoryPanel
            subjects={subjects}
            subjectId={activeSubjectId}
            activeTopicId={activeTopicId}
            activeSubStrandId={activeSubStrandId}
            activeSubStrandLabel={activeSubStrandLabel}
            currentConversationId={storeConversationId}
            className="hidden lg:flex"
            onConversationSelect={() => setHistoryDrawerOpen(false)}
            staggerReveal={false}
          />

          <div
            className={cn(
              'fixed inset-0 z-40 bg-black/30 transition-opacity duration-300 ease-out lg:hidden',
              historyDrawerOpen ? 'opacity-100' : 'pointer-events-none opacity-0',
            )}
            onClick={() => setHistoryDrawerOpen(false)}
            aria-hidden="true"
          />

          <aside
            className={cn(
              'fixed inset-y-0 left-0 z-50 w-[88vw] max-w-90 bg-background shadow-xl transition-all duration-500 ease-out will-change-transform lg:hidden',
              historyDrawerOpen ? 'translate-x-0 opacity-100' : '-translate-x-full opacity-90',
            )}
            aria-hidden={!historyDrawerOpen}
          >
            <ConversationHistoryPanel
              subjects={subjects}
              subjectId={activeSubjectId}
              activeTopicId={activeTopicId}
              activeSubStrandId={activeSubStrandId}
              activeSubStrandLabel={activeSubStrandLabel}
              currentConversationId={storeConversationId}
              className="flex w-full"
              onConversationSelect={() => setHistoryDrawerOpen(false)}
              staggerReveal={historyDrawerOpen}
            />
          </aside>
        </div>

        {voiceMode && <VoiceAmbientHud onClose={toggleVoiceMode} />}
      </div>
    </div>
  );
}
