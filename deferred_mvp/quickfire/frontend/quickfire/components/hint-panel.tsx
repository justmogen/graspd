import { cn } from '@/lib/cn';

import { useHintStore } from '../store/use-hint-store';
import type { HintPanelProps, HintCardProps } from '../types';

export function HintPanel({ hints }: HintPanelProps) {
  const expandedHint = useHintStore((state) => state.expandedHint);
  const unlockedHints = useHintStore((state) => state.unlockedHints);
  const unlockTimers = useHintStore((state) => state.unlockTimers);
  const toggleHint = useHintStore((state) => state.toggleHint);

  return (
    <div className="glass-card p-4 md:p-6 h-full flex flex-col gap-4 md:gap-6 relative overflow-hidden">
      <div className="absolute -top-32 -right-32 w-80 h-80 bg-primary/10 rounded-full blur-3xl pointer-events-none" />

      <div className="flex items-center justify-between border-b border-border pb-4 md:pb-5 relative z-10">
        <div className="flex items-center gap-3 md:gap-4">
          <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl bg-linear-to-br from-primary to-accent-blue flex items-center justify-center shadow-glow shrink-0">
            <span className="material-symbols-outlined text-inverse text-[24px] md:text-[28px]">
              psychology
            </span>
          </div>
          <div>
            <h3 className="font-bold text-lg md:text-xl text-foreground tracking-tight font-display">
              AI Tutor Hints
            </h3>
            <p className="text-xs md:text-sm text-primary mt-0.5 font-medium">
              Stuck? Let me guide you step-by-step.
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-4 flex-1 overflow-y-auto scrollbar-thin pr-2 relative z-10">
        {hints.map((hint, index) => {
          const isUnlocked = unlockedHints.includes(index);
          const timeToUnlock = unlockTimers[index] || 0;

          return (
            <HintCard
              key={index}
              hint={{ ...hint, isLocked: !isUnlocked }}
              isExpanded={expandedHint === index}
              onToggle={() => toggleHint(index, hints.length)}
              timeToUnlock={timeToUnlock}
            />
          );
        })}
      </div>

      <button className="w-full glass-panel rounded-xl p-4 md:p-5 flex items-center justify-center gap-3 border border-border hover:bg-raised transition-all group relative z-10">
        <span className="material-symbols-outlined text-muted group-hover:text-foreground transition-colors">
          lock
        </span>
        <span className="font-bold tracking-widest uppercase text-xs md:text-sm text-muted group-hover:text-foreground transition-colors">
          Show Full Solution
        </span>
      </button>
    </div>
  );
}

function HintCard({ hint, isExpanded, onToggle, timeToUnlock = 0 }: HintCardProps) {
  if (hint.isLocked) {
    return (
      <button
        onClick={onToggle}
        className="glass-panel rounded-xl border border-border overflow-hidden hover:border-primary/40 hover:bg-raised transition-all cursor-pointer group"
        disabled={timeToUnlock > 0}
      >
        <div className="p-4 md:p-5 flex items-center justify-between">
          <div className="flex items-center gap-3 opacity-60 group-hover:opacity-100 transition-opacity">
            <div className="w-8 h-8 rounded-full bg-sunken flex items-center justify-center border border-border group-hover:border-primary/50 group-hover:text-primary transition-all">
              <span className="material-symbols-outlined text-sm">
                {timeToUnlock > 0 ? 'schedule' : 'lock_open'}
              </span>
            </div>
            <div className="flex flex-col items-start">
              <span className="font-semibold text-muted group-hover:text-foreground transition-colors">
                {hint.title}
              </span>

              {timeToUnlock > 0 ? (
                <span className="text-xs text-primary font-mono">Unlocks in {timeToUnlock}s</span>
              ) : (
                <span className="text-xs text-primary font-medium">Ready to unlock</span>
              )}
            </div>
          </div>

          <span className="material-symbols-outlined text-muted group-hover:text-foreground transition-colors">
            expand_more
          </span>
        </div>
      </button>
    );
  }

  return (
    <div className="glass-card rounded-xl border border-primary/40 overflow-hidden bg-linear-to-br from-primary/10 to-transparent">
      <button
        onClick={onToggle}
        className="w-full p-4 flex items-center justify-between cursor-pointer border-b border-primary/20 bg-primary/10 hover:bg-primary/15 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center border border-primary/30">
            <span className="material-symbols-outlined text-inverse text-sm">lightbulb</span>
          </div>
          <span className="font-bold text-foreground tracking-wide">{hint.title}</span>
        </div>

        <span
          className={cn(
            'material-symbols-outlined text-foreground transition-transform duration-300',
            isExpanded && 'rotate-180',
          )}
        >
          expand_more
        </span>
      </button>

      {isExpanded && (
        <div className="p-4 md:p-5 text-foreground text-sm leading-relaxed bg-surface/40 animate-slide-down">
          <p className="mb-4 whitespace-pre-line">{hint.content}</p>
        </div>
      )}
    </div>
  );
}
