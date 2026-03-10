/**
 * LearningPathSidebar
 *
 * Right panel: mastery ring (static demo) + learning path stepper.
 * This panel is narrower to give the chat maximum space.
 */

import { MasteryRing } from '@/components/ui/mastery-ring';
import { cn } from '@/lib/cn';
import type { LearningStep } from '../types';

/* ─── Types ──────────────────────────────────────────────────── */

interface LearningPathSidebarProps {
  mastery: number;
  strandLabel: string;
  steps: LearningStep[];
  progressLabel: string;
}

/* ─── Step icon ──────────────────────────────────────────────── */

function StepIcon({ status }: { status: LearningStep['status'] }) {
  const base =
    'flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full ring-4 ring-background';

  if (status === 'completed') {
    return (
      <div className={cn(base, 'bg-primary')}>
        <span className="material-symbols-outlined text-xs text-inverse">check</span>
      </div>
    );
  }
  if (status === 'active') {
    return (
      <div className={cn(base, 'bg-primary shadow-[0_0_10px_rgba(100,103,242,0.55)]')}>
        <div className="h-2 w-2 rounded-full bg-white" />
      </div>
    );
  }
  return (
    <div className={cn(base, 'border border-border bg-raised')}>
      <span className="material-symbols-outlined text-[10px] text-muted">lock</span>
    </div>
  );
}

/* ─── Component ─────────────────────────────────────────────── */

export function LearningPathSidebar({
  mastery,
  strandLabel,
  steps,
  progressLabel,
}: LearningPathSidebarProps) {
  const activeIdx = steps.findIndex((s) => s.status === 'active');
  const progressPercent = activeIdx >= 0 ? ((activeIdx + 0.5) / steps.length) * 100 : 0;

  return (
    <aside className="hidden w-72 flex-col gap-4 overflow-y-auto pr-1 xl:flex">
      {/* ── Mastery card ──────────────────────────────────── */}
      <div className="relative flex flex-col items-center gap-3 overflow-hidden rounded-2xl border border-border bg-surface p-5">
        <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-primary/8 blur-2xl" />
        <h3 className="flex w-full items-center gap-2 text-sm font-bold text-foreground">
          <span className="material-symbols-outlined text-base text-primary">insights</span>
          Mastery Level
        </h3>
        <MasteryRing percentage={mastery} size={112} className="my-1" />
        <p className="text-center text-xs text-muted">
          Great progress in <strong className="text-foreground">{strandLabel}</strong>
        </p>
        <span className="rounded-md bg-sunken px-2 py-0.5 text-[10px] font-medium text-faint uppercase">
          Demo data
        </span>
      </div>

      {/* ── Learning path ─────────────────────────────────── */}
      <div className="flex-1 rounded-2xl border border-border bg-surface p-5">
        <h3 className="mb-4 flex items-center justify-between text-sm font-bold text-foreground">
          <span className="flex items-center gap-2">
            <span className="material-symbols-outlined text-base text-primary">route</span>
            Learning Path
          </span>
          <span className="rounded-lg bg-sunken px-2 py-0.5 text-xs font-semibold text-muted">
            {progressLabel}
          </span>
        </h3>

        <div className="relative flex flex-col gap-5 pl-3">
          <div className="absolute bottom-5 left-4.25 top-1 w-0.5 bg-border" />
          <div
            className="absolute left-4.25 top-1 w-0.5 bg-linear-to-b from-primary to-accent-blue transition-[height] duration-500 ease-out"
            style={{ height: `${progressPercent}%` }}
          />

          {steps.map((step) => (
            <div
              key={step.id}
              className={cn('relative z-10 flex gap-3', step.status === 'locked' && 'opacity-50')}
            >
              <StepIcon status={step.status} />
              <div
                className={cn(
                  step.status === 'active' &&
                    'flex-1 rounded-xl border border-primary/20 bg-primary-muted p-3',
                )}
              >
                <h4
                  className={cn(
                    'text-sm font-semibold',
                    step.status === 'active' ? 'text-foreground' : 'text-muted',
                  )}
                >
                  {step.label}
                </h4>
                <p
                  className={cn(
                    'mt-0.5 flex items-center gap-1 text-xs',
                    step.status === 'active' ? 'text-primary' : 'text-faint',
                  )}
                >
                  {step.status === 'active' && (
                    <span className="material-symbols-outlined text-xs">psychology</span>
                  )}
                  {step.detail}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
