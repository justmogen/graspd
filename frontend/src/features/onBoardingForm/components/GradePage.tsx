// Grade selection step — full-page grid layout with selectable grade cards.

import { ArrowLeft, ArrowRight, Info } from 'lucide-react';

import { useOnboarding } from '../store/useOnboardingStore';
import { GradeSelector } from './ui/gradeSelector';
import { Button } from '@/components/ui/button';

// Derives curriculum label from selected grade for the info banner
function getCurriculumLabel(grade: number): string {
  return grade <= 6 ? 'CBC Primary' : 'CBC Junior Secondary';
}

// ─── Component ────────────────────────────────────────────────────────────────

export function GradePage() {
  const grade = useOnboarding((s) => s.grade);
  const setGrade = useOnboarding((s) => s.setGrade);
  const setStep = useOnboarding((s) => s.setStep);
  const submit = useOnboarding((s) => s.submit);
  const isSubmitting = useOnboarding((s) => s.isSubmitting);

  return (
    <div className="flex flex-col gap-6 sm:gap-8">
      {/* Title section — centered, no gradient */}
      <div className="text-center">
        <h1 className="mb-2 text-2xl font-extrabold tracking-tight text-foreground sm:mb-3 sm:text-3xl">
          Select your Grade
        </h1>
        <p className="mx-auto max-w-2xl text-base leading-relaxed text-muted">
          This helps us tailor the curriculum and AI responses to your specific academic level.
        </p>
      </div>

      {/* Grade selector grid */}
      <GradeSelector selected={grade} onSelect={setGrade} />

      {/* Info disclaimer */}
      {grade !== null ? (
        <div className="flex items-start gap-3 rounded-xl border border-primary/15 bg-primary-muted px-5 py-4">
          <Info size={16} className="mt-0.5 shrink-0 text-primary" />
          <div className="text-sm">
            <p className="font-semibold text-foreground">
              Grade {grade} &middot; {getCurriculumLabel(grade)}
            </p>
            <p className="mt-0.5 leading-relaxed text-muted">
              AI-generated study guides and quizzes will align with this curriculum. You can update
              this later in Settings.
            </p>
          </div>
        </div>
      ) : (
        <div className="flex items-start gap-3 rounded-xl border border-border bg-sunken/50 px-5 py-4">
          <Info size={16} className="mt-0.5 shrink-0 text-faint" />
          <p className="text-sm leading-relaxed text-muted">
            Your selection determines the complexity of AI-generated content and ensures it aligns
            with regional curriculum standards.
          </p>
        </div>
      )}

      {/* Navigation */}
      <div className="flex flex-row items-center justify-between gap-3">
        <Button
          type="button"
          variant="secondary"
          onClick={() => setStep('identity')}
          className="h-12 w-auto items-center justify-center gap-2 px-6 text-sm font-medium"
        >
          <ArrowLeft size={16} />
          Back
        </Button>
        <Button
          type="button"
          variant="primary"
          onClick={() => void submit()}
          disabled={grade === null || isSubmitting}
          className="h-12 min-w-40 items-center justify-center gap-2 px-8 text-sm font-semibold"
        >
          {isSubmitting ? (
            <>
              <span className="material-symbols-outlined animate-spin text-base">
                progress_activity
              </span>
              Saving...
            </>
          ) : (
            <>
              Complete setup
              <ArrowRight size={16} />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
