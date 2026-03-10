import { useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useShallow } from 'zustand/shallow';
import { useSearch, useNavigate } from '@tanstack/react-router';

import { TopBar } from '@/components/ui/top-bar';
import { ProfileAvatar } from '@/features/profile';
import { useTutoringStore } from './store/tutoring-store';
import { SUBJECTS } from './types';
import { DEMO_LEARNING_PATH, DEMO_MASTERY } from './data';
import { useSessionHistory } from './hooks/use-session-history';
import { endSession, getSession, type Session } from '@/lib/session-api';

import { SubjectSidebar } from './components/subject-sidebar';
import { ChatPanel } from './components/chat-panel';
import { LearningPathSidebar } from './components/learning-path-sidebar';

/* ─── Component ─────────────────────────────────────────────── */

export default function TutoringPage() {
  const {
    grade,
    subject,
    activeSubStrandId,
    activeSubStrandLabel,
    messages,
    isStreaming,
    setSubject,
    setSessionId,
    selectTopic,
    sendMessage,
  } = useTutoringStore(
    useShallow((s) => ({
      grade: s.grade,
      subject: s.subject,
      activeSubStrandId: s.activeSubStrandId,
      activeSubStrandLabel: s.activeSubStrandLabel,
      messages: s.messages,
      isStreaming: s.isStreaming,
      setSubject: s.setSubject,
      setSessionId: s.setSessionId,
      selectTopic: s.selectTopic,
      sendMessage: s.sendMessage,
    })),
  );

  const { sessionId = null, subject: subjectParam } = useSearch({ from: '/tutoring/' });

  // ── History & session data queries ───────────────────────────────────────────

  // Read sessionId from the STORE (not URL) so history refetches immediately
  // after selectTopic creates a new session and sets it — before URL updates.
  const storeSessionId = useTutoringStore((s) => s.sessionId);
  const { data: historyMessages, isSuccess: historyLoaded } = useSessionHistory(storeSessionId);

  const { data: sessionData, isSuccess: sessionLoaded } = useQuery({
    queryKey: ['session', sessionId],
    queryFn: (): Promise<Session> => getSession(sessionId!),
    enabled: !!sessionId,
    staleTime: Infinity,
    gcTime: 1000 * 60 * 30,
  });

  // ── Effects ──────────────────────────────────────────────────────────────────

  // Sync URL subject → store (guards against clearing messages for same subject).
  useEffect(() => {
    if (subjectParam && subjectParam !== subject) setSubject(subjectParam);
  }, [subjectParam, subject, setSubject]);

  // On initial page load (refresh/bookmark), populate store sessionId from URL.
  // NOT reactive to URL changes after that — selectTopic owns subsequent changes.
  const didInitRef = useRef(false);
  useEffect(() => {
    if (didInitRef.current) return;
    didInitRef.current = true;
    if (sessionId) setSessionId(sessionId);
  }, [sessionId, setSessionId]);

  // Clear store sessionId when leaving the page.
  useEffect(() => {
    return () => setSessionId(null);
  }, [setSessionId]);

  // Keep URL in sync with store (after selectTopic creates a session).
  const navigate = useNavigate();
  useEffect(() => {
    if (!storeSessionId) return;
    if (sessionId === storeSessionId) return;
    const subjectId = subject.toLowerCase().replace(/ /g, '_');
    void navigate({ to: '/tutoring', search: { sessionId: storeSessionId, subject: subjectId } });
  }, [storeSessionId, navigate, sessionId, subject]);

  // Restore topic selection from session row on page refresh.
  useEffect(() => {
    if (sessionLoaded && sessionData) {
      const { activeSubStrandId: storeId } = useTutoringStore.getState();
      if (!storeId && sessionData.activeSubStrandId) {
        useTutoringStore.setState({
          activeSubStrandId: sessionData.activeSubStrandId,
          activeSubStrandLabel: sessionData.activeSubStrandLabel,
        });
      }
    }
  }, [sessionLoaded, sessionData]);

  // Hydrate messages from DB on page refresh (when store has no messages yet).
  useEffect(() => {
    if (historyLoaded) {
      const { messages: current } = useTutoringStore.getState();
      if (current.length === 0) {
        useTutoringStore.setState({ messages: historyMessages ?? [] });
      }
      if (subjectParam) {
        localStorage.removeItem(`graspd-anon-history-${subjectParam}`);
      }
    }
  }, [historyLoaded, historyMessages, subjectParam]);

  // End session when student navigates away.
  useEffect(() => {
    if (!sessionId) return;
    return () => {
      void endSession(sessionId).catch(console.error);
    };
  }, [sessionId]);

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
          onSubjectSelect={setSubject}
          onTopicSelect={(sub, strand) => {
            void selectTopic(sub.id, sub.label, strand.label);
          }}
        />

        {/* Center chat */}
        <ChatPanel
          messages={messages}
          isStreaming={isStreaming}
          onSend={(text) => {
            void sendMessage(text);
          }}
          subjectLabel={subjectLabel}
          subStrandLabel={activeSubStrandLabel}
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
