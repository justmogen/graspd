/**
 * LearningPathSidebar
 *
 * Right panel: mastery ring (static demo) + learning path stepper.
 * This panel is narrower to give the chat maximum space.
 */

import { Check, Lock, Brain } from 'lucide-react';

import { GlassCard } from '@/components/ui/glass-card';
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
        <Check size={12} className="text-inverse" strokeWidth={3} />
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
      <Lock size={10} className="text-muted" />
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
    <aside className="flex w-72 flex-col gap-4 overflow-y-auto pr-1">
      {/* ── Mastery card ──────────────────────────────────── */}
      <GlassCard className="relative flex flex-col items-center gap-3 overflow-hidden p-5">
        <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-primary/8 blur-2xl" />
        <h3 className="w-full text-base font-semibold text-foreground">Mastery Level</h3>
        <MasteryRing percentage={mastery} size={112} className="my-1" />
        <p className="text-center text-xs text-muted">
          Great progress in <strong className="text-foreground">{strandLabel}</strong>!
        </p>
        <span className="rounded-md bg-sunken px-2 py-0.5 text-[10px] font-medium text-faint uppercase">
          Demo data
        </span>
      </GlassCard>

      {/* ── Learning path ─────────────────────────────────── */}
      <GlassCard className="flex-1 p-5">
        <h3 className="mb-4 flex items-center justify-between text-base font-semibold text-foreground">
          Learning Path
          <span className="rounded-md bg-sunken px-2 py-0.5 text-xs text-muted">
            {progressLabel}
          </span>
        </h3>

        <div className="relative flex flex-col gap-5 pl-3">
          <div className="absolute bottom-5 left-[17px] top-1 w-0.5 bg-border" />
          <div
            className="absolute left-[17px] top-1 w-0.5 bg-gradient-to-b from-primary to-accent-blue transition-[height] duration-500 ease-out"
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
                    'glass-panel flex-1 rounded-lg border-primary/20 p-2.5',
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
                  {step.status === 'active' && <Brain size={11} />}
                  {step.detail}
                </p>
              </div>
            </div>
          ))}
        </div>
      </GlassCard>
    </aside>
  );
}
