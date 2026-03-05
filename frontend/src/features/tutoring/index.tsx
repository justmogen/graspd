/**
 * TutoringPage
 *
 * Main page orchestrator. Three-column layout:
 *   Left:   SubjectSidebar (subject + API-driven topic tree)
 *   Center: ChatPanel (takes majority of space)
 *   Right:  LearningPathSidebar (mastery ring + stepper)
 *
 * State:
 *   - Zustand store for chat, subject/topic selection
 *   - TanStack Query for topic tree data (via useTopics hook)
 */

import { useShallow } from 'zustand/shallow';

import { TopBar } from '@/components/ui/top-bar';
import { useTutoringStore } from './store/tutoring-store';
import { SUBJECTS } from './types';
import { DEMO_LEARNING_PATH, DEMO_MASTERY } from './data';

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
      selectTopic: s.selectTopic,
      sendMessage: s.sendMessage,
    })),
  );

  const subjectLabel = SUBJECTS.find((s) => s.id === subject)?.label ?? subject;

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background">
      <TopBar>
        {/* Fake student avatar — replace with real user data once auth is wired */}
        <div className="flex items-center gap-2.5">
          <span className="text-sm font-medium text-foreground/70">Student</span>
          <div
            aria-label="Student avatar"
            className="flex size-8 items-center justify-center rounded-full bg-primary/15 text-sm font-semibold text-primary ring-2 ring-primary/25"
          >
            S
          </div>
        </div>
      </TopBar>

      <main className="flex flex-1 gap-4 overflow-hidden p-4">
        {/* Left sidebar — narrower */}
        <SubjectSidebar
          activeSubjectId={subject}
          activeSubStrandId={activeSubStrandId}
          grade={grade}
          onSubjectSelect={setSubject}
          onTopicSelect={(sub, _strand) => selectTopic(sub.id, sub.label)}
        />

        {/* Center chat — flex-1 takes maximum space */}
        <ChatPanel
          messages={messages}
          isStreaming={isStreaming}
          onSend={(text) => {
            void sendMessage(text);
          }}
          subjectLabel={subjectLabel}
          subStrandLabel={activeSubStrandLabel}
        />

        {/* Right sidebar — narrower */}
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
