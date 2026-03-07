//main component for grade selection step of onboarding sequence

import { ArrowLeft, ArrowRight, Info } from 'lucide-react';

import { useOnboardingStore } from '../store/useOnboardingStore';
import { GradeSelector } from './ui/gradeSelector';

// ─── Component ────────────────────────────────────────────────────────────────

export function GradePage() {
  const grade = useOnboardingStore((s) => s.grade);
  const setGrade = useOnboardingStore((s) => s.setGrade);
  const setStep = useOnboardingStore((s) => s.setStep);

  return (
    <div className="flex flex-col gap-7">
      {/* Heading */}
      <div>
        <h1 className="gradient-text mb-2 text-3xl font-black tracking-tight">Select Your Grade</h1>
        <p className="text-base leading-relaxed text-muted">
          This tailors AI explanations and resources to your exact academic level.
        </p>
      </div>

      {/* Grade grid */}
      <GradeSelector selected={grade} onSelect={setGrade} />

      {/* Info banner — shown once a grade is selected */}
      {grade !== null && (
        <div className="flex items-start gap-3 rounded-xl border border-primary/20 bg-primary-muted px-4 py-3.5 text-sm">
          <Info size={16} className="mt-0.5 shrink-0 text-primary" />
          <p className="text-muted">
            You&apos;ve selected <span className="font-bold text-foreground">Grade {grade}</span>.
            All AI-generated study guides, quizzes, and resources will align with this level. You
            can update this in settings at any time.
          </p>
        </div>
      )}

      {/* Navigation */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setStep('identity')}
          className="animated-border-btn flex h-12 items-center justify-center gap-2 px-5 text-sm font-medium"
        >
          <ArrowLeft size={16} />
          Back
        </button>
        <button
          type="button"
          disabled={grade === null}
          onClick={() => setStep('goals')}
          className="animated-border-btn-primary flex h-12 flex-1 items-center justify-center gap-2 text-sm font-semibold"
        >
          Continue
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
