// Goals step — presents three learning goal cards and finalises onboarding.

import { ArrowLeft, Info, Loader2, RocketIcon } from 'lucide-react';

import { useOnboarding } from '../store/useOnboardingStore';
import { GoalSelector } from './ui/goalSelector';
import { Button } from '@/components/ui/button';

// ─── Component ────────────────────────────────────────────────────────────────

export function GoalsPage() {
  const goal = useOnboarding((s) => s.goal);
  const setGoal = useOnboarding((s) => s.setGoal);
  const setStep = useOnboarding((s) => s.setStep);
  const submit = useOnboarding((s) => s.submit);
  const isSubmitting = useOnboarding((s) => s.isSubmitting);

  return (
    <div className="flex flex-col gap-6 sm:gap-8">
      {/* Title section — centered, no gradient */}
      <div className="text-center">
        <h1 className="mb-2 text-2xl font-extrabold tracking-tight text-foreground sm:mb-3 sm:text-3xl">
          What&apos;s your primary goal?
        </h1>
        <p className="mx-auto max-w-2xl text-base leading-relaxed text-muted">
          Choose the path that best matches your learning objectives — your workspace will be built
          around it.
        </p>
      </div>

      {/* Goal selector grid */}
      <GoalSelector selected={goal} onSelect={setGoal} />

      {/* Info disclaimer */}
      <div className="flex items-start gap-3 rounded-xl border border-primary/15 bg-primary-muted px-5 py-4">
        <Info size={16} className="mt-0.5 shrink-0 text-primary" />
        <p className="text-sm leading-relaxed text-muted">
          Your choice shapes how the AI structures lessons and practice sessions. You can change
          this at any time from Settings.
        </p>
      </div>

      {/* Navigation */}
      <div className="flex flex-row items-center justify-between gap-3">
        <Button
          type="button"
          variant="secondary"
          disabled={isSubmitting}
          onClick={() => setStep('grade')}
          className="h-12 w-auto items-center justify-center gap-2 px-6 text-sm font-medium"
        >
          <ArrowLeft size={16} />
          Back
        </Button>
        <Button
          type="button"
          variant="primary"
          disabled={goal === null || isSubmitting}
          onClick={() => void submit()}
          className="h-12 min-w-48 items-center justify-center gap-2 px-8 text-sm font-semibold"
        >
          {isSubmitting ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Initialising…
            </>
          ) : (
            <>
              Initialise Workspace
              <RocketIcon size={16} />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
