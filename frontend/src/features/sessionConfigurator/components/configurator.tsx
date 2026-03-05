import { ModeCard } from './modeCard';
import { TuningPanel } from './tuningPanel';
import { SESSION_MODES } from '../types/session';
import { useSessionConfigStore } from '../store/useSessionConfigStore';

export function Configurator() {
  const activeMode = useSessionConfigStore((s) => s.activeMode);
  const difficulty = useSessionConfigStore((s) => s.difficulty);
  const subject = useSessionConfigStore((s) => s.subject);
  const setActiveMode = useSessionConfigStore((s) => s.setActiveMode);
  const setDifficulty = useSessionConfigStore((s) => s.setDifficulty);
  const setSubject = useSessionConfigStore((s) => s.setSubject);
  const initializeSession = useSessionConfigStore((s) => s.initializeSession);
  return (
    <div className="min-h-screen bg-background flex flex-col font-sans overflow-x-hidden">
      <nav className="h-16 border-b border-border bg-glass sticky top-0 z-sticky backdrop-blur-md flex items-center justify-between px-6 lg:px-10 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xs bg-primary flex items-center justify-center text-inverse font-bold text-lg shadow-glow">
            D
          </div>
          <span className="font-bold text-foreground">
            DeepStudy<span className="text-primary">.ai</span>
          </span>
        </div>
      </nav>

      <main className="relative z-10 flex-1 p-6 lg:p-10 max-w-7xl mx-auto w-full flex flex-col gap-10">
        <header className="space-y-2">
          <h1 className="text-4xl font-extrabold text-foreground tracking-tight sm:text-5xl">
            Design Your Practice Session
          </h1>
          <p className="text-muted text-lg max-w-2xl font-medium">
            Select a mode and fine‑tune parameters.
          </p>
        </header>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {SESSION_MODES.map((mode) => (
            <ModeCard
              key={mode.id}
              {...mode}
              isActive={activeMode === mode.id}
              onSelect={setActiveMode}
            />
          ))}
        </section>

        <TuningPanel
          difficulty={difficulty}
          subject={subject}
          onDifficultyChange={setDifficulty}
          onSubjectChange={setSubject}
          onInitialize={initializeSession}
        />
      </main>
    </div>
  );
}
