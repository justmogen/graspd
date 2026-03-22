import { useState, useEffect, useMemo, useRef, type ElementType } from 'react';
import { useSearch, useNavigate } from '@tanstack/react-router';
import { MessageSquare as ChatIcon, History as HistoryIcon } from 'lucide-react';

import { useTutoringStore } from './store/tutoring-store';
import { useUserStore } from '@/stores/user-store';
import { SUBJECTS } from './types';
import { cn } from '@/lib/cn';
import { AppNavRail } from '@/components/shared/app-nav-rail';
import { useTaxonomy } from './hooks/use-taxonomy';

import { ChatPanel } from './components/chat-panel';
import { SessionHistoryPanel } from './components/session-history-panel';
import { VoiceAmbientHud } from './components/voice-ambient/voice-ambient-hud';

/* ─── Mobile tab type ──────────────────────────────────────── */
type MobileTab = 'chat' | 'history';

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
    subtopics: Array<{ id: string; name: string; normalizedLabel: string }>;
  }>;
};

type TutoringViewModel = {
  subjectId: string;
  contextEnabled: boolean;
  activeTopicId: string | null;
  activeStrandLabel: string | null;
  activeSubStrandId: string | null;
  activeSubStrandLabel: string | null;
  messages: Array<{
    id: string;
    role: 'user' | 'assistant';
    content: string;
    createdAt: number;
  }>;
  isStreaming: boolean;
  isLoadingSession: boolean;
  sessionStartedAt: Date;
  voiceMode: boolean;
  setMode: (mode: 'deep_dive' | 'quickfire') => void;
  setContextEnabled: (enabled: boolean) => void;
  toggleVoiceMode: () => void;
  restoreSession: (id: string) => Promise<void>;
  selectSubject: (subjectId: string) => void;
  selectTopic: (
    subStrandId: string,
    subStrandLabel: string,
    topicId: string,
    topicLabel: string,
    forceReset?: boolean,
  ) => Promise<void> | void;
  sendMessage: (text: string) => Promise<void>;
  editAndResendMessage: (id: string, text: string) => Promise<void>;
  stopStreaming: () => void;
  sessionId: string | null;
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

function getDefaultTopicSelection(subject: TaxonomySubject | undefined): {
  topicId: string;
  topicLabel: string;
  subtopicId: string;
  subtopicLabel: string;
} | null {
  if (!subject || subject.topics.length === 0) return null;

  const firstTopic = [...subject.topics].sort((a, b) => a.sortOrder - b.sortOrder)[0];
  if (!firstTopic) return null;

  const firstSubtopic = [...firstTopic.subtopics].sort((a, b) =>
    a.normalizedLabel.localeCompare(b.normalizedLabel),
  )[0];

  return {
    topicId: firstTopic.id,
    topicLabel: firstTopic.name,
    subtopicId: firstSubtopic?.id ?? firstTopic.id,
    subtopicLabel: firstSubtopic?.name ?? firstTopic.name,
  };
}

/* ─── Component ─────────────────────────────────────────────── */

export default function TutoringPage() {
  const tutoring = useTutoringStore() as unknown as TutoringViewModel;
  const subjectId = tutoring.subjectId;
  const activeTopicId = tutoring.activeTopicId;
  const activeStrandLabel = tutoring.activeStrandLabel;
  const activeSubStrandId = tutoring.activeSubStrandId;
  const activeSubStrandLabel = tutoring.activeSubStrandLabel;
  const contextEnabled = tutoring.contextEnabled;
  const messages = tutoring.messages;
  const isStreaming = tutoring.isStreaming;
  const isLoadingSession = tutoring.isLoadingSession;
  const voiceMode = tutoring.voiceMode;
  const setMode = tutoring.setMode;
  const toggleVoiceMode = tutoring.toggleVoiceMode;
  const restoreSession = tutoring.restoreSession;
  const selectSubject = tutoring.selectSubject;
  const selectTopic = tutoring.selectTopic;
  const setContextEnabled = tutoring.setContextEnabled;
  const sendMessage = tutoring.sendMessage;
  const editAndResendMessage = tutoring.editAndResendMessage;
  const stopStreaming = tutoring.stopStreaming;

  const { sessionId: urlSessionId = null, subject: subjectParam, mode: modeParam } = useSearch({
    from: '/tutoring/',
  });

  const navigate = useNavigate();
  const grade = useUserStore((s) => s.grade ?? 7);
  const studentName = useUserStore((s) => s.firstName);
  const storeSessionId = tutoring.sessionId;
  const taxonomyData = useTaxonomy(grade).data as unknown;
  const subjects = useMemo<TaxonomySubject[]>(() => {
    const rawSubjects =
      taxonomyData && typeof taxonomyData === 'object'
        ? (taxonomyData as { subjects?: unknown }).subjects
        : undefined;
    if (!Array.isArray(rawSubjects)) return [];
    return rawSubjects.filter(isTaxonomySubject);
  }, [taxonomyData]);

  // Mobile tab state
  const [mobileTab, setMobileTab] = useState<MobileTab>('chat');

  // ── Effect 1: URL sessionId → restore session ──────────────────────────
  const prevUrlSessionRef = useRef<string | null>(null);
  useEffect(() => {
    if (urlSessionId && urlSessionId !== prevUrlSessionRef.current) {
      prevUrlSessionRef.current = urlSessionId;
      void restoreSession(urlSessionId);
    } else if (!urlSessionId && prevUrlSessionRef.current) {
      prevUrlSessionRef.current = null;
    }
  }, [urlSessionId, restoreSession]);

  // ── Effect 2: Store sessionId → URL sync ───────────────────────────────
  useEffect(() => {
    if (!storeSessionId) return;
    if (storeSessionId === urlSessionId) return;
    prevUrlSessionRef.current = storeSessionId;
    void navigate({
      to: '/tutoring',
      search: { sessionId: storeSessionId, subject: subjectId },
    });
  }, [storeSessionId, urlSessionId, navigate, subjectId]);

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
      search: { subject: normalizedUrlSubjectId, mode: modeParam, sessionId: urlSessionId ?? undefined },
      replace: true,
    });
  }, [subjectParam, normalizedUrlSubjectId, modeParam, urlSessionId, navigate]);

  // ── Init ───────────────────────────────────────────────────────────────
  const didInitRef = useRef(false);
  useEffect(() => {
    if (didInitRef.current || subjects.length === 0) return;
    didInitRef.current = true;
    if (!urlSessionId) {
      selectSubject(normalizedUrlSubjectId ?? subjects[0].id);
    }
  }, [urlSessionId, normalizedUrlSubjectId, subjects, selectSubject]);

  // ── Derived ────────────────────────────────────────────────────────────
  const activeSubjectId = normalizedUrlSubjectId ?? subjectId;
  const activeSubject = subjects.find((s) => s.id === activeSubjectId);

  const resolvedTopicLabel = useMemo(() => {
    if (activeStrandLabel) return activeStrandLabel;
    if (!activeTopicId || !activeSubject) return null;
    return activeSubject.topics.find((t) => t.id === activeTopicId)?.name ?? null;
  }, [activeStrandLabel, activeTopicId, activeSubject]);

  const resolvedSubtopicLabel = useMemo(() => {
    if (activeSubStrandLabel) return activeSubStrandLabel;
    if (!activeSubStrandId || !activeSubject) return null;

    for (const topic of activeSubject.topics) {
      const subtopic = topic.subtopics.find((s) => s.id === activeSubStrandId);
      if (subtopic) return subtopic.name;
    }

    return resolvedTopicLabel;
  }, [activeSubStrandLabel, activeSubStrandId, activeSubject, resolvedTopicLabel]);

  const defaultTopicSelection = useMemo(
    () => getDefaultTopicSelection(activeSubject),
    [activeSubject],
  );

  // Ensure Ask & Solve starts with a valid topic even without left topic panel.
  useEffect(() => {
    if (urlSessionId) return;
    if (!defaultTopicSelection) return;
    if (activeTopicId && activeSubStrandId) return;

    void selectTopic(
      defaultTopicSelection.subtopicId,
      defaultTopicSelection.subtopicLabel,
      defaultTopicSelection.topicId,
      defaultTopicSelection.topicLabel,
    );
  }, [
    urlSessionId,
    defaultTopicSelection,
    activeTopicId,
    activeSubStrandId,
    selectTopic,
  ]);

  const subjectLabel =
    activeSubject?.name ??
    SUBJECTS.find((s) => s.id === activeSubject?.slug)?.label ??
    'Tutoring';
  const canStartChat = Boolean(activeTopicId);

  // ── Mobile tabs config ─────────────────────────────────────────────────
  const tabs: { key: MobileTab; label: string; icon: ElementType }[] = [
    { key: 'chat', label: 'Chat', icon: ChatIcon },
    { key: 'history', label: 'History', icon: HistoryIcon },
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <AppNavRail active="tutoring" className="hidden lg:flex" />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <nav className="flex shrink-0 border-b border-border/40 bg-background lg:hidden">
          {tabs.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setMobileTab(key)}
              className={cn(
                'relative flex flex-1 items-center justify-center gap-1.5 py-3 text-[12px] font-semibold transition-colors',
                mobileTab === key ? 'text-primary' : 'text-muted hover:text-foreground',
              )}
            >
              <Icon className="w-4 h-4" strokeWidth={mobileTab === key ? 2.5 : 2} />
              <span>{label}</span>
              {mobileTab === key && (
                <span className="absolute bottom-0 left-1/4 right-1/4 h-0.5 rounded-full bg-primary" />
              )}
            </button>
          ))}
        </nav>

        <div className="flex min-h-0 flex-1 overflow-hidden">
          <main
            className={cn(
              'min-w-0 flex-1 overflow-hidden',
              mobileTab === 'chat' ? 'flex' : 'hidden lg:flex',
            )}
          >
            <ChatPanel
              messages={messages}
              isStreaming={isStreaming}
              isLoadingSession={isLoadingSession}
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
              strandLabel={resolvedTopicLabel}
              subStrandLabel={resolvedSubtopicLabel}
              contextEnabled={contextEnabled}
              canStartChat={canStartChat}
              studentName={studentName}
              subjects={subjects}
              subjectId={activeSubjectId}
              activeTopicId={activeTopicId}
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

          <SessionHistoryPanel
            subjects={subjects}
            subjectId={activeSubjectId}
            activeTopicId={activeTopicId}
            activeSubStrandId={activeSubStrandId}
            activeSubStrandLabel={activeSubStrandLabel}
            currentSessionId={storeSessionId}
            className={cn(mobileTab === 'history' ? 'flex' : 'hidden lg:flex')}
            onSessionSelect={() => setMobileTab('chat')}
          />
        </div>

        {voiceMode && <VoiceAmbientHud onClose={toggleVoiceMode} />}
      </div>
    </div>
  );
}
