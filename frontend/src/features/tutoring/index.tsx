import { useEffect, useRef } from 'react';
import { useShallow } from 'zustand/shallow';
import { useSearch, useNavigate } from '@tanstack/react-router';

import { NavBar } from '@/features/dashboard/components/nav-bar';
import { useTutoringStore } from './store/tutoring-store';
import { useUserStore } from '@/stores/user-store';
import { SUBJECTS } from './types';

import { SubjectSidebar } from './components/subject-sidebar';
import { ChatPanel } from './components/chat-panel';
import { SessionHistoryPanel } from './components/session-history-panel';
import { VoiceAmbientHud } from './components/voice-ambient/voice-ambient-hud';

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
    setSessionId,
    toggleVoiceMode,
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
      voiceMode: s.voiceMode,
      setMode: s.setMode,
      setSessionId: s.setSessionId,
      toggleVoiceMode: s.toggleVoiceMode,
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

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background">
      <NavBar />

      <main className="flex flex-1 gap-0 overflow-hidden bg-background">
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
          voiceMode={voiceMode}
          onVoiceModeToggle={toggleVoiceMode}
          onSend={(text) => {
            void sendMessage(text);
          }}
          subjectId={subject}
          subjectLabel={subjectLabel}
          strandLabel={activeStrandLabel}
          subStrandLabel={activeSubStrandLabel}
          studentName={studentName}
          sessionStartedAt={sessionStartedAt}
        />

        {/* Right panel */}
        <SessionHistoryPanel
          subjectId={subject}
          activeSubStrandId={activeSubStrandId}
          activeSubStrandLabel={activeSubStrandLabel}
        />
      </main>

      {/* Voice mode ambient HUD — non-blocking floating interface */}
      {voiceMode && <VoiceAmbientHud onClose={toggleVoiceMode} />}
    </div>
  );
}
