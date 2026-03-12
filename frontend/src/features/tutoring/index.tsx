import { useEffect, useRef } from 'react';
import { useShallow } from 'zustand/shallow';
import { useSearch, useNavigate } from '@tanstack/react-router';

import { TopBar } from '@/components/ui/top-bar';
import { ProfileAvatar } from '@/features/profile';
import { useTutoringStore } from './store/tutoring-store';
import { useUserStore } from '@/stores/user-store';
import { SUBJECTS } from './types';

import { SubjectSidebar } from './components/subject-sidebar';
import { ChatPanel } from './components/chat-panel';
import { SessionContextPanel } from './components/session-context-panel';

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
    isEnded,
    setMode,
    setSessionId,
    setIsEnded,
    restoreSession,
    selectSubject,
    selectTopic,
    sendMessage,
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
      isEnded: s.isEnded,
      setMode: s.setMode,
      setSessionId: s.setSessionId,
      setIsEnded: s.setIsEnded,
      restoreSession: s.restoreSession,
      selectSubject: s.selectSubject,
      selectTopic: s.selectTopic,
      sendMessage: s.sendMessage,
    })),
  );

  const {
    sessionId = null,
    subject: subjectParam,
    mode: modeParam,
  } = useSearch({ from: '/tutoring/' });

  // Grade and name come from the shared user store (synced once in __root.tsx)
  const grade = useUserStore((s) => s.grade ?? 7);
  const studentName = useUserStore((s) => s.firstName);

  // ── Effects ──────────────────────────────────────────────────────────────────

  // Sync URL subject → store (guards against clearing messages for same subject).
  useEffect(() => {
    // Only update store if URL param has changed and is different from store state
    // This prevents race conditions where the store updates first and effect reverts it
    if (subjectParam && subjectParam !== subject) {
      void selectSubject(subjectParam);
    }
  }, [subjectParam, subject, selectSubject]);

  // Sync URL mode → store.
  useEffect(() => {
    if (modeParam === 'deep_dive' || modeParam === 'quickfire') {
      setMode(modeParam);
    }
  }, [modeParam, setMode]);

  // On first load: if URL has a sessionId, restore it; otherwise create a
  // subject-level session so the student lands in an active workspace.
  const didInitRef = useRef(false);
  useEffect(() => {
    if (didInitRef.current) return;
    didInitRef.current = true;
    if (sessionId) {
      void restoreSession(sessionId);
    } else {
      // First visit from session configurator — create subject-level session
      void selectSubject(subject);
    }
  }, [sessionId, restoreSession, subject, selectSubject]);

  // Clear store sessionId when leaving the page.
  useEffect(() => {
    return () => setSessionId(null);
  }, [setSessionId]);

  // Keep URL in sync with store (after selectTopic/selectSubject creates a session).
  const navigate = useNavigate();
  const storeSessionId = useTutoringStore((s) => s.sessionId);
  useEffect(() => {
    // If we have a stored session, but the current URL subject doesn't match the
    // store's subject (e.g. user just clicked a new subject), don't revert the URL
    // to the old session. Wait for the store to update to the new subject.
    if (subjectParam && subject !== subjectParam) return;

    if (!storeSessionId) return;
    if (sessionId === storeSessionId) return;
    void navigate({ to: '/tutoring', search: { sessionId: storeSessionId, subject } });
  }, [storeSessionId, navigate, sessionId, subject, subjectParam]);

  // ── Derived ──────────────────────────────────────────────────────────────────

  const subjectLabel = SUBJECTS.find((s) => s.id === subject)?.label ?? subject;

  const handleEndSession = () => {
    setIsEnded(true);
  };

  const handleStartAnother = () => {
    // Re-initiate a fresh subject-level session (store resets isEnded/sessionStartedAt)
    void selectSubject(subject);
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background">
      <TopBar
        center={
          <div className="hidden items-center gap-2 rounded-full bg-primary-muted px-3 py-1 sm:flex">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
            </span>
            <span className="text-xs font-semibold text-primary">{subjectLabel} Session</span>
          </div>
        }
        right={<ProfileAvatar />}
      />

      <main className="flex flex-1 gap-0 overflow-hidden lg:gap-4 lg:p-4">
        {/* Left sidebar — subject + topic tree */}
        <SubjectSidebar
          activeSubjectId={subjectParam ?? subject}
          activeSubStrandId={activeSubStrandId}
          grade={grade}
          onSubjectSelect={(newSubject) => {
            // Only navigate URL - let the effect handle the store update
            const currentSubject = subjectParam ?? subject;
            if (newSubject !== currentSubject) {
              void navigate({ to: '/tutoring', search: { subject: newSubject, mode: modeParam } });
            }
          }}
          onTopicSelect={(sub, strand) => {
            void selectTopic(sub.id, sub.label, strand.label);
          }}
        />

        {/* Center chat */}
        <ChatPanel
          messages={messages}
          isStreaming={isStreaming}
          isLoadingSession={isLoadingSession}
          isEnded={isEnded}
          onSend={(text) => {
            void sendMessage(text);
          }}
          onStartAnother={handleStartAnother}
          subjectId={subject}
          subjectLabel={subjectLabel}
          strandLabel={activeStrandLabel}
          subStrandLabel={activeSubStrandLabel}
          studentName={studentName}
          sessionStartedAt={sessionStartedAt}
        />

        {/* Right panel */}
        <SessionContextPanel
          grade={grade}
          subject={subject}
          subjectLabel={subjectLabel}
          strandLabel={activeStrandLabel}
          subStrandLabel={activeSubStrandLabel}
          sessionStartedAt={sessionStartedAt}
          messageCount={messages.length}
          onEndSession={handleEndSession}
        />
      </main>
    </div>
  );
}
