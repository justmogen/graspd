import type { FooterProps } from '../types';

export function Footer({ progress }: FooterProps) {
  const progressPercent = (progress.completed / progress.total) * 100;

  return (
    <footer className="glass-panel-heavy z-20 flex flex-col lg:flex-row w-full items-center justify-between border-t border-border px-4 md:px-8 py-3 md:py-5 gap-4 lg:gap-0 bg-background/95 backdrop-blur-sm">
      <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6 lg:gap-10 w-full lg:w-auto">
        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-bold uppercase tracking-widest text-muted text-center sm:text-left">
            Progress
          </span>
          <div className="flex items-center gap-4">
            <span className="font-mono text-lg md:text-xl font-bold text-foreground">
              {progress.completed}
              <span className="text-sm text-muted">/{progress.total}</span>
            </span>
            <div className="h-2 w-32 md:w-40 overflow-hidden rounded-full bg-sunken">
              <div
                className="gradient-primary h-full rounded-full shadow-glow transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        <div className="h-px w-20 sm:h-10 sm:w-px bg-border" />

        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-bold uppercase tracking-widest text-muted text-center sm:text-left">
            Current Score
          </span>
          <span className="gradient-text font-mono text-lg md:text-xl font-bold text-center sm:text-left">
            {progress.score}%
          </span>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6 w-full lg:w-auto">
        <div className="glass-badge flex items-center gap-2 md:gap-3 rounded-pill border-primary/20 bg-primary/5 px-4 md:px-5 py-2 md:py-2.5">
          <span className="material-symbols-outlined animate-pulse text-[18px] md:text-[20px] text-primary">
            schedule
          </span>
          <span className="font-mono font-bold tracking-wide text-primary text-sm md:text-base">
            {progress.timeRemaining} remaining
          </span>
        </div>

        <button className="animated-border-btn-primary flex items-center gap-2 rounded-full px-6 md:px-8 py-2.5 md:py-3 font-bold transition-transform hover:-translate-y-0.5 active:translate-y-0 w-full sm:w-auto justify-center">
          Finish &amp; Submit
          <span className="material-symbols-outlined text-[16px] md:text-[18px]">send</span>
        </button>
      </div>
    </footer>
  );
}
