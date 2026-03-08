/**
 * TutoringPage
 *
 * Main page orchestrator. Three-column layout:
 *   Left:   SubjectSidebar (subject + API-driven topic tree)
 *   Center: ChatPanel (takes majority of space)
 *   Right:  LearningPathSidebar (mastery ring + stepper)
 *
 * State:
 *   - Zustand store for chat, subject/topic selection, and sessionId
 *   - TanStack Query for topic tree data (via useTopics hook) and session history
 */

import { useEffect } from 'react';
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
  // ── Store — destructure first so all values are available to effects below ──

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

  // ── URL search params ────────────────────────────────────────────────────────

  const { sessionId = null, subject: subjectParam } = useSearch({ from: '/tutoring/' });

  // ── TanStack Query — fetch prior conversation history ─────────────────────

  const { data: historyMessages, isSuccess: historyLoaded } = useSessionHistory(sessionId);

  // ── TanStack Query — fetch session data to restore topic selection ────────

  const { data: sessionData, isSuccess: sessionLoaded } = useQuery({
    queryKey: ['session', sessionId],
    queryFn: (): Promise<Session> => getSession(sessionId!),
    enabled: !!sessionId,
    staleTime: Infinity,
    gcTime: 1000 * 60 * 30,
  });

  // ── Effects ──────────────────────────────────────────────────────────────────

  // Sync URL subject → store. Guard prevents clearing messages for same subject.
  useEffect(() => {
    if (subjectParam && subjectParam !== subject) setSubject(subjectParam);
  }, [subjectParam, subject, setSubject]);

  // Sync URL sessionId → store so streamAIResponse includes it in every /ask call.
  // Cleanup clears it when the student navigates away.
  useEffect(() => {
    setSessionId(sessionId);
    return () => {
      setSessionId(null);
    };
  }, [sessionId, setSessionId]);

  // When the store's sessionId updates (lazy creation, etc) make sure the URL
  // reflects the current value. This lets the history hook reload on refresh.
  const navigate = useNavigate();
  const currentSessionId = useTutoringStore((s) => s.sessionId);
  useEffect(() => {
    if (!currentSessionId) return;
    // Avoid a navigation if the param already matches
    if (sessionId === currentSessionId) return;
    const subjectId = subject.toLowerCase().replace(/ /g, '_');
    void navigate({ to: '/tutoring', search: { sessionId: currentSessionId, subject: subjectId } });
  }, [currentSessionId, navigate, sessionId, subject]);

  // Restore active topic/sub-strand from session data on refresh.
  // Only apply if the store has no active selection yet (prevents overwriting
  // a topic the user just clicked before the query resolved).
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

  // Hydrate store with prior session history once the query resolves.
  // Always use the DB result when available — even an empty array is the
  // authoritative state for a freshly created session.
  // Clear the per-subject localStorage fallback so stale anon messages
  // don't bleed into a new session on a subsequent refresh.
  useEffect(() => {
    if (historyLoaded) {
      useTutoringStore.setState({ messages: historyMessages ?? [] });
      // Remove the localStorage entry for this specific subject so a future
      // unauthenticated visit doesn't show DB-session messages as "anon" ones.
      if (subjectParam) {
        localStorage.removeItem(`graspd-anon-history-${subjectParam}`);
      }
    }
  }, [historyLoaded, historyMessages, subjectParam]);

  // Mark session as ended when the student closes or navigates away from the page.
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
          onTopicSelect={(sub, _strand) => selectTopic(sub.id, sub.label)}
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
