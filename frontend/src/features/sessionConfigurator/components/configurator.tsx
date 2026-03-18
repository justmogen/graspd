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
    timerMinutes,
    setActiveMode,
    setDifficulty,
    setSubject,
    setQuestionDensity,
    toggleAiHints,
    toggleStrictTimer,
    setTimerMinutes,
    adjustTimer,
  } = useSessionConfigStore(useShallow((s) => s));

  /**
   * Navigate to tutoring page with the configured subject pre-selected.
   * No session is created here — that happens when the student clicks a
   * specific sub-strand on the tutoring page.
   */
  const handleStart = () => {
    if (activeMode === 'quickfire') {
      void navigate({ to: '/quickfire' });
      return;
    }

    // subject is already a canonical ID (e.g. 'mathematics', 'pre_technical_studies')
    const modeId = activeMode === 'deep-dive' ? 'deep_dive' : 'quickfire';
    void navigate({ to: '/tutoring', search: { subject, mode: modeId } });
  };

  return (
    <div className="flex flex-col overflow-hidden bg-background">
      <main className="relative z-10 p-4 sm:p-6 lg:p-10 pb-8 max-w-350 mx-auto w-full flex flex-col gap-6 sm:gap-8 lg:gap-10">
        <header className="space-y-2">
          <h1 className="text-2xl sm:text-[32px] font-bold leading-tight text-foreground tracking-tight">
            Design Your Practice Session
          </h1>
          <p className="text-muted text-base sm:text-lg max-w-2xl font-medium">
            Select a mode and fine‑tune parameters.
          </p>
        </header>

        {/* 2 cols on mobile, 4 cols on md+ */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 lg:gap-6 xl:gap-8 auto-rows-fr">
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
          <TuningPanel
            activeMode={activeMode}
            difficulty={difficulty}
            subject={subject}
            questionDensity={questionDensity}
            aiHints={aiHints}
            strictTimer={strictTimer}
            timerMinutes={timerMinutes}
            onDifficultyChange={setDifficulty}
            onSubjectChange={setSubject}
            onQuestionDensityChange={setQuestionDensity}
            onToggleAiHints={toggleAiHints}
            onToggleStrictTimer={toggleStrictTimer}
            onTimerAdjust={adjustTimer}
            onTimerPresetSelect={setTimerMinutes}
            onInitialize={handleStart}
          />
        </div>
      </main>
    </div>
  );
}
