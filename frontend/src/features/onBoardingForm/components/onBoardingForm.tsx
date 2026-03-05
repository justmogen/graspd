/**
 * onBoardingForm.tsx — Root form component for the onboarding flow.
 *
 * Orchestrates all sub-sections; state lives in OnboardingContext so
 * child components never receive prop-drilled setters.
 *
 * TODO: Connect handleSubmit → POST /api/user/onboarding once the
 *       backend onboarding endpoint is ready. The payload shape is
 *       already aligned with ExtendedOnboardingState.
 */

import React, { useState } from 'react';
import { Sparkles, ArrowRight } from 'lucide-react';
import { useOnboarding } from './context';
import type { Grade, Pace, ContentFormat } from './data';
import GradeSelector from './ui/gradeSelector';
import GoalSelector from './ui/goalSelector';
import PreferenceSelector from './ui/preferenceSelector';
import ChallengeSelector from './ui/challengeSelector';

export function OnboardingForm() {
  const {
    grade,
    goals,
    pace,
    format,
    challenges,
    isSubmitting,
    setGrade,
    toggleGoal,
    setPace,
    setFormat,
    toggleChallenge,
    setSubmitting,
  } = useOnboarding();

  // Local-only error state — not worth putting in global store
  const [submitError, setSubmitError] = useState<string | null>(null);

  // ── Submit handler ───────────────────────────────────────────────────────

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitting(true);

    try {
      const payload = {
        grade,
        goals,
        pace,
        format,
        challenges,
        isSubmitting,
        submittedAt: new Date().toISOString(),
        platform: 'web-v1',
      };

      console.log('🚀 Dispatching Onboarding Payload:', payload);

      // TODO: Uncomment when backend is ready:
      // await api.post('/api/user/onboarding', payload);
      // navigate({ to: '/dashboard' });

      alert('Learning path initialized! Redirecting to workspace...');
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Something went wrong. Please try again.';
      setSubmitError(message);
    } finally {
      setSubmitting(false);
    }
  };

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="w-full max-w-3xl animate-in fade-in slide-in-from-bottom-6 duration-700">

      {/* ── Glassmorphism container ── */}
      <div className="glass-card relative overflow-hidden p-8 sm:p-12">

        {/* Subtle brand accent — decorative only */}
        <div
          className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none select-none"
          aria-hidden="true"
        >
          {/* <BrainCircuit className="w-28 h-28 text-primary" /> */}
        </div>

        {/* ── Header ── */}
        <header className="text-center relative z-10 mb-14">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-muted text-primary text-xs font-bold uppercase tracking-wider mb-4">
            <Sparkles className="w-3 h-3" />
            graspd
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-foreground tracking-tight mb-4">
            Welcome to your{' '}
            <span className="gradient-text">GeniusPath</span>!
          </h1>
          <p className="text-muted text-base max-w-lg mx-auto leading-relaxed">
            We’ll customize your AI tutor based on your grade, goals, and
            unique learning style.
          </p>
        </header>

        {/* ── Form ── */}
        <form onSubmit={handleSubmit} className="space-y-14 relative z-10">

          {/* 1. Grade selection */}
          <GradeSelector
            selected={grade}
            onSelect={(val: Grade) => setGrade(val)}
          />

          {/* 2. Goal selection (multi-select, max 3) */}
          <GoalSelector
            selected={goals}
            onToggle={toggleGoal}
          />

          {/* 3. Learning-style preferences */}
          <PreferenceSelector
            pace={pace}
            format={format}
            onChange={(field, val) =>
              field === 'pace' ? setPace(val as Pace) : setFormat(val as ContentFormat)
            }
          />

          {/* 4. Challenge identification for personalised AI support */}
          <ChallengeSelector
            selected={challenges}
            onToggle={toggleChallenge}
          />

          {/* ── CTA ── */}
          <div className="pt-6 border-t border-border">
            {submitError && (
              <p className="text-sm text-error text-center mb-4">{submitError}</p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="
                w-full py-5 rounded-xl gradient-button text-inverse
                font-bold text-lg shadow-glow
                hover:shadow-float hover:-translate-y-0.5
                active:scale-[0.98] transition-all duration-300
                flex items-center justify-center gap-3 group
                disabled:opacity-60 disabled:cursor-not-allowed
                disabled:hover:translate-y-0 disabled:hover:shadow-glow
              "
            >
              {isSubmitting ? (
                <>
                  <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Initializing...
                </>
              ) : (
                <>
                  <span>Initialize My Learning Path</span>
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1.5 transition-transform duration-300" />
                </>
              )}
            </button>
          </div>

        </form>
      </div>

      {/* Step progress dots */}
      <div className="mt-6 flex justify-center gap-2" aria-hidden="true">
        <div className="w-2 h-2 rounded-full bg-primary" />
        <div className="w-2 h-2 rounded-full bg-border" />
        <div className="w-2 h-2 rounded-full bg-border" />
      </div>

    </div>
  );
}

export default OnboardingForm;
