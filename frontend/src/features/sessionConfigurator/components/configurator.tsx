import { useEffect } from 'react';
import { useShallow } from 'zustand/shallow';
import { useNavigate } from '@tanstack/react-router';

import { ModeCard } from './modeCard';
import { TuningPanel } from './tuningPanel';
import { SESSION_MODES } from '../types/session';
import { useSessionConfigStore } from '../store/useSessionConfigStore';

export function Configurator() {
  const navigate = useNavigate();

  const {
    activeMode,
    difficulty,
    subject,
    questionDensity,
    aiHints,
    strictTimer,
    sessionId,
    isStarting,
    setActiveMode,
    setDifficulty,
    setSubject,
    setQuestionDensity,
    toggleAiHints,
    toggleStrictTimer,
    initializeSession,
  } = useSessionConfigStore(useShallow((s) => s));

  // When sessionId becomes non-null after a successful createSession call,
  // navigate to the tutoring page and then reset the session state so the
  // back-button doesn't immediately re-trigger navigation on remount.
  useEffect(() => {
    if (!sessionId) return;
    const subjectId = subject.toLowerCase().replace(/ /g, '_');
    void navigate({ to: '/tutoring', search: { sessionId, subject: subjectId } });
    return () => {
      useSessionConfigStore.setState({ sessionId: null, isStarting: false });
    };
  }, [sessionId, subject, navigate]);

  return (
    <div className="flex min-h-screen flex-col overflow-hidden bg-background">
      <main className="relative z-10 p-4 sm:p-6 lg:p-10 max-w-7xl mx-auto w-full flex flex-col gap-8 lg:gap-10">
        <header className="space-y-2">
          <h1 className="text-2xl sm:text-[32px] font-bold leading-tight text-foreground tracking-tight">
            Design Your Practice Session
          </h1>
          <p className="text-muted text-base sm:text-lg max-w-2xl font-medium">
            Select a mode and fine‑tune parameters.
          </p>
        </header>

        {/* 2 cols on mobile, 4 cols on md+ */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 md:gap-6">
          {SESSION_MODES.map((mode) => (
            <ModeCard
              key={mode.id}
              {...mode}
              isActive={activeMode === mode.id}
              onSelect={setActiveMode}
            />
          ))}
        </section>

        <div className="w-full">
          {/* TuningPanel owns the "Initialize Session" StatefulButton in its footer.
              isStarting disables it externally while the API call is in-flight. */}
          <TuningPanel
            activeMode={activeMode}
            difficulty={difficulty}
            subject={subject}
            questionDensity={questionDensity}
            aiHints={aiHints}
            strictTimer={strictTimer}
            onDifficultyChange={setDifficulty}
            onSubjectChange={setSubject}
            onQuestionDensityChange={setQuestionDensity}
            onToggleAiHints={toggleAiHints}
            onToggleStrictTimer={toggleStrictTimer}
            isStarting={isStarting}
            onInitialize={initializeSession}
          />
        </div>
      </main>
    </div>
  );
}
