import { useEffect, useRef } from 'react';
import { useShallow } from 'zustand/shallow';
import { useSearch, useNavigate } from '@tanstack/react-router';

import { TopBar } from '@/components/ui/top-bar';
import { ProfileAvatar } from '@/features/profile';
import { useTutoringStore } from './store/tutoring-store';
import { useUserStore } from '@/stores/user-store';
import { SUBJECTS } from './types';
import { DEMO_LEARNING_PATH, DEMO_MASTERY } from './data';

import { SubjectSidebar } from './components/subject-sidebar';
import { ChatPanel } from './components/chat-panel';
import { LearningPathSidebar } from './components/learning-path-sidebar';

/* ─── Component ─────────────────────────────────────────────── */

export default function TutoringPage() {
  const {
    subject,
    activeSubStrandId,
    activeSubStrandLabel,
    messages,
    isStreaming,
    isLoadingSession,
    setSubject,
    setMode,
    setSessionId,
    restoreSession,
    selectSubject,
    selectTopic,
    sendMessage,
  } = useTutoringStore(
    useShallow((s) => ({
      subject: s.subject,
      activeSubStrandId: s.activeSubStrandId,
      activeSubStrandLabel: s.activeSubStrandLabel,
      messages: s.messages,
      isStreaming: s.isStreaming,
      isLoadingSession: s.isLoadingSession,
      setSubject: s.setSubject,
      setMode: s.setMode,
      setSessionId: s.setSessionId,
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
    if (subjectParam && subjectParam !== subject) setSubject(subjectParam);
  }, [subjectParam, subject, setSubject]);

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
    if (!storeSessionId) return;
    if (sessionId === storeSessionId) return;
    // subject is already an ID (e.g. 'mathematics') — no transformation needed
    void navigate({ to: '/tutoring', search: { sessionId: storeSessionId, subject } });
  }, [storeSessionId, navigate, sessionId, subject]);

  // Sessions stay open so the student can resume later.
  // Ending is explicit via a future "end session" button.

  // ── Derived ──────────────────────────────────────────────────────────────────

  const subjectLabel = SUBJECTS.find((s) => s.id === subject)?.label ?? subject;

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
        {/* Left sidebar */}
        <SubjectSidebar
          activeSubjectId={subject}
          activeSubStrandId={activeSubStrandId}
          grade={grade}
          onSubjectSelect={(newSubject) => {
            void selectSubject(newSubject);
            void navigate({ to: '/tutoring', search: { subject: newSubject, mode: modeParam } });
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
          onSend={(text) => {
            void sendMessage(text);
          }}
          subjectId={subject}
          subjectLabel={subjectLabel}
          subStrandLabel={activeSubStrandLabel}
          studentName={studentName}
        />

        {/* Right sidebar */}
        <LearningPathSidebar
          mastery={DEMO_MASTERY.percentage}
          strandLabel={DEMO_MASTERY.strandLabel}
          steps={DEMO_LEARNING_PATH}
          progressLabel={`${DEMO_MASTERY.completedSteps}/${DEMO_MASTERY.totalSteps}`}
        />
      </main>
    </div>
  );
}
