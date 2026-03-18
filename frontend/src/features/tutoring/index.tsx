import { useState, useEffect, useRef } from 'react';
import { useShallow } from 'zustand/shallow';
import { useSearch, useNavigate } from '@tanstack/react-router';
import {
  BookOpen as SubjectsIcon,
  MessageSquare as ChatIcon,
  History as HistoryIcon,
} from 'lucide-react';

import { useTutoringStore } from './store/tutoring-store';
import { useUserStore } from '@/stores/user-store';
import { SUBJECTS } from './types';
import { cn } from '@/lib/cn';
import { NavBar } from '@/components/shared/nav-bar';

import { SubjectSidebar } from './components/subject-sidebar';
import { ChatPanel } from './components/chat-panel';
import { SessionHistoryPanel } from './components/session-history-panel';
import { VoiceAmbientHud } from './components/voice-ambient/voice-ambient-hud';

/* ─── Mobile tab type ──────────────────────────────────────── */
type MobileTab = 'subjects' | 'chat' | 'history';

/* ─── Component ─────────────────────────────────────────────── */

export default function TutoringPage() {
  const {
    subject,
    activeStrandLabel,
    activeSubStrandId,
    activeSubStrandLabel,
    messages,
    isStreaming,
    isLoadingSession,
    sessionStartedAt,
    voiceMode,
    setMode,
    toggleVoiceMode,
    restoreSession,
    selectSubject,
    selectTopic,
    sendMessage,
    editAndResendMessage,
    stopStreaming,
  } = useTutoringStore(
    useShallow((s) => ({
      subject: s.subject,
      activeStrandLabel: s.activeStrandLabel,
      activeSubStrandId: s.activeSubStrandId,
      activeSubStrandLabel: s.activeSubStrandLabel,
      messages: s.messages,
      isStreaming: s.isStreaming,
      isLoadingSession: s.isLoadingSession,
      sessionStartedAt: s.sessionStartedAt,
      voiceMode: s.voiceMode,
      setMode: s.setMode,
      toggleVoiceMode: s.toggleVoiceMode,
      restoreSession: s.restoreSession,
      selectSubject: s.selectSubject,
      selectTopic: s.selectTopic,
      sendMessage: s.sendMessage,
      editAndResendMessage: s.editAndResendMessage,
      stopStreaming: s.stopStreaming,
    })),
  );

  const {
    sessionId: urlSessionId = null,
    subject: subjectParam,
    mode: modeParam,
  } = useSearch({ from: '/tutoring/' });

  const navigate = useNavigate();
  const grade = useUserStore((s) => s.grade ?? 7);
  const studentName = useUserStore((s) => s.firstName);
  const storeSessionId = useTutoringStore((s) => s.sessionId);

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
      search: { sessionId: storeSessionId, subject },
    });
  }, [storeSessionId, urlSessionId, navigate, subject]);

  // ── Effect 3: URL mode → store ─────────────────────────────────────────
  useEffect(() => {
    if (modeParam === 'deep_dive' || modeParam === 'quickfire') {
      setMode(modeParam);
    }
  }, [modeParam, setMode]);

  // ── Init ───────────────────────────────────────────────────────────────
  const didInitRef = useRef(false);
  useEffect(() => {
    if (didInitRef.current) return;
    didInitRef.current = true;
    if (!urlSessionId) {
      selectSubject(subjectParam ?? subject);
    }
  }, [urlSessionId, subjectParam, subject, selectSubject]);

  // ── Derived ────────────────────────────────────────────────────────────
  const subjectLabel = SUBJECTS.find((s) => s.id === subject)?.label ?? subject;

  // ── Mobile tabs config ─────────────────────────────────────────────────
  const tabs: { key: MobileTab; label: string; icon: React.ElementType }[] = [
    { key: 'subjects', label: 'Subjects', icon: SubjectsIcon },
    { key: 'chat', label: 'Chat', icon: ChatIcon },
    { key: 'history', label: 'History', icon: HistoryIcon },
  ];

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background">
      {/* ── Global Header ─────────────────────────────── */}
      <NavBar title={subjectLabel} />

      {/* ── Mobile tab bar (top, underline style) ──────────── */}
      <nav className="flex lg:hidden shrink-0 border-b border-border/40 bg-background">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setMobileTab(key)}
            className={cn(
              'relative flex flex-1 items-center justify-center gap-1.5 py-2.5 text-[12px] font-semibold transition-colors',
              mobileTab === key ? 'text-primary' : 'text-muted hover:text-foreground',
            )}
          >
            <Icon className="w-4 h-4" strokeWidth={mobileTab === key ? 2.5 : 2} />
            <span>{label}</span>
            {/* Active underline */}
            {mobileTab === key && (
              <span className="absolute bottom-0 left-1/4 right-1/4 h-[2px] rounded-full bg-primary" />
            )}
          </button>
        ))}
      </nav>

      {/* ── Main 3-column content ──────────────────────────── */}
      <div className="flex flex-1 flex-row overflow-hidden">
        {/* Left sidebar */}
        <SubjectSidebar
          activeSubjectId={subjectParam ?? subject}
          activeSubStrandId={activeSubStrandId}
          grade={grade}
          className={cn(mobileTab === 'subjects' ? 'flex' : 'hidden lg:flex')}
          onSubjectSelect={(newSubject) => {
            selectSubject(newSubject);
            void navigate({
              to: '/tutoring',
              search: { subject: newSubject, mode: modeParam },
            });
            setMobileTab('chat');
          }}
          onTopicSelect={(sub, strand) => {
            void selectTopic(sub.id, sub.label, strand.label);
            setMobileTab('chat');
          }}
        />

        {/* Center chat */}
        <main
          className={cn(
            'flex flex-1 overflow-hidden',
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
            subjectId={subject}
            subjectLabel={subjectLabel}
            strandLabel={activeStrandLabel}
            subStrandLabel={activeSubStrandLabel}
            studentName={studentName}
            sessionStartedAt={sessionStartedAt}
          />
        </main>

        {/* Right history panel */}
        <SessionHistoryPanel
          subjectId={subject}
          activeSubStrandId={activeSubStrandId}
          activeSubStrandLabel={activeSubStrandLabel}
          className={cn(mobileTab === 'history' ? 'flex' : 'hidden lg:flex')}
          onSessionSelect={() => setMobileTab('chat')}
        />

        {/* Voice mode */}
        {voiceMode && <VoiceAmbientHud onClose={toggleVoiceMode} />}
      </div>
    </div>
  );
}
