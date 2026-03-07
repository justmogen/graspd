import { ModeCard } from './modeCard';
import { TuningPanel } from './tuningPanel';
import { SESSION_MODES } from '../types/session';
import { useSessionConfigStore } from '../store/useSessionConfigStore';

export function Configurator() {
  const activeMode = useSessionConfigStore((s) => s.activeMode);
  const difficulty = useSessionConfigStore((s) => s.difficulty);
  const subject = useSessionConfigStore((s) => s.subject);
  const questionDensity = useSessionConfigStore((s) => s.questionDensity);
  const aiHints = useSessionConfigStore((s) => s.aiHints);
  const strictTimer = useSessionConfigStore((s) => s.strictTimer);

  const setActiveMode = useSessionConfigStore((s) => s.setActiveMode);
  const setDifficulty = useSessionConfigStore((s) => s.setDifficulty);
  const setSubject = useSessionConfigStore((s) => s.setSubject);
  const setQuestionDensity = useSessionConfigStore((s) => s.setQuestionDensity);
  const toggleAiHints = useSessionConfigStore((s) => s.toggleAiHints);
  const toggleStrictTimer = useSessionConfigStore((s) => s.toggleStrictTimer);
  const initializeSession = useSessionConfigStore((s) => s.initializeSession);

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
            onInitialize={initializeSession}
          />
        </div>
      </main>
    </div>
  );
}
