//wraps goalSelector with layout, text and navigation
//interacts with onboarding store to set grade and navigate between steps

import { ArrowLeft, Loader2, Sparkles } from 'lucide-react';

import { useOnboardingStore } from '../store/useOnboardingStore';
import { GoalSelector } from './ui/goalSelector';

// ─── Component ────────────────────────────────────────────────────────────────

export function GoalsPage() {
  const goal = useOnboardingStore((s) => s.goal);
  const setGoal = useOnboardingStore((s) => s.setGoal);
  const setStep = useOnboardingStore((s) => s.setStep);
  const submit = useOnboardingStore((s) => s.submit);
  const isSubmitting = useOnboardingStore((s) => s.isSubmitting);

  return (
    <div className="flex flex-col gap-7">
      {/* Heading */}
      <div>
        <h1 className="gradient-text mb-2 text-3xl font-black tracking-tight">
          What&apos;s your primary goal?
        </h1>
        <p className="text-base leading-relaxed text-muted">
          Choose the path that best matches your learning objectives your workspace will be built
          around it.
        </p>
      </div>

      {/* Goal selector */}
      <GoalSelector selected={goal} onSelect={setGoal} />

      {/* Navigation */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={isSubmitting}
          onClick={() => setStep('grade')}
          className="animated-border-btn flex h-12 items-center justify-center gap-2 px-5 text-sm font-medium"
        >
          <ArrowLeft size={16} />
          Back
        </button>
        <button
          type="button"
          disabled={goal === null || isSubmitting}
          onClick={() => void submit()}
          className="animated-border-btn-primary flex h-12 flex-1 items-center justify-center gap-2 text-sm font-semibold"
        >
          {isSubmitting ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Initialising…
            </>
          ) : (
            <>
              Initialise Workspace
              <Sparkles size={16} />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
