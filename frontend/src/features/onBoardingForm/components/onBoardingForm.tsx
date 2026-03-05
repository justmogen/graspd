/**
 * onBoardingForm.tsx — Root form component for the onboarding flow.
 *
 * State lives in useOnboarding (Zustand) — no prop drilling, no Provider.
 *
 * TODO: Connect handleSubmit → POST /api/user/onboarding once the
 *       backend onboarding endpoint is ready.
 */

import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { StatefulButton } from '@/components/ui/stateful-button';
import { useOnboarding } from '../store/useOnboardingStore';
import type { Grade, Pace, ContentFormat } from './data';
import GradeSelector from './ui/gradeSelector';
import GoalSelector from './ui/goalSelector';
import PreferenceSelector from './ui/preferenceSelector';
import ChallengeSelector from './ui/challengeSelector';

export function OnboardingForm() {
  const grade = useOnboarding((s) => s.grade);
  const goals = useOnboarding((s) => s.goals);
  const pace = useOnboarding((s) => s.pace);
  const format = useOnboarding((s) => s.format);
  const challenges = useOnboarding((s) => s.challenges);
  const setGrade = useOnboarding((s) => s.setGrade);
  const toggleGoal = useOnboarding((s) => s.toggleGoal);
  const setPace = useOnboarding((s) => s.setPace);
  const setFormat = useOnboarding((s) => s.setFormat);
  const toggleChallenge = useOnboarding((s) => s.toggleChallenge);

  // submitError is UI-only — intentionally kept local, not in the store
  const [submitError, setSubmitError] = useState<string | null>(null);

  // ── Submit ───────────────────────────────────────────────────────────────

  const handleSubmit = (): Promise<void> => {
    setSubmitError(null);

    const payload = { grade, goals, pace, format, challenges };
    console.warn('🚀 Onboarding payload:', payload);

    // TODO: replace with real call when backend is ready:
    // return api.post('/api/user/onboarding', payload).then(() => navigate({ to: '/dashboard' }));
    return Promise.resolve();
  };

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center p-4 md:p-8">
      <div className="w-full max-w-3xl animate-in fade-in slide-in-from-bottom-6 duration-700">
        <div className="glass-card relative overflow-hidden p-8 sm:p-12">
          {/* ── Header ── */}
          <header className="text-center relative z-10 mb-14">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-muted text-primary text-xs font-bold uppercase tracking-wider mb-4">
              <Sparkles className="w-3 h-3" />
              graspd
            </div>
            <h1 className="text-4xl sm:text-5xl font-extrabold text-foreground tracking-tight mb-4">
              Welcome to your <span className="gradient-text">GeniusPath</span>!
            </h1>
            <p className="text-muted text-base max-w-lg mx-auto leading-relaxed">
              We’ll customize your AI tutor based on your grade, goals, and unique learning style.
            </p>
          </header>

          <div className="space-y-14 relative z-10">
            {/* 1. Grade selection */}
            <GradeSelector selected={grade} onSelect={(val: Grade) => setGrade(val)} />

            {/* 2. Goal selection (multi-select, max 3) */}
            <GoalSelector selected={goals} onToggle={toggleGoal} />

            {/* 3. Learning-style preferences */}
            <PreferenceSelector
              pace={pace}
              format={format}
              onChange={(field, val) =>
                field === 'pace' ? setPace(val as Pace) : setFormat(val as ContentFormat)
              }
            />

            {/* 4. Challenge identification for personalised AI support */}
            <ChallengeSelector selected={challenges} onToggle={toggleChallenge} />

            <div className="pt-6 border-t border-border space-y-4">
              {submitError && <p className="text-sm text-error text-center">{submitError}</p>}
              <StatefulButton
                onClick={handleSubmit}
                successLabel="Learning path ready!"
                loadingLabel="Initializing..."
              >
                Initialize My Learning Path
              </StatefulButton>
            </div>
          </div>
        </div>

        {/* Step progress dots */}
        <div className="mt-6 flex justify-center gap-2" aria-hidden="true">
          <div className="w-2 h-2 rounded-full bg-primary" />
          <div className="w-2 h-2 rounded-full bg-border" />
          <div className="w-2 h-2 rounded-full bg-border" />
        </div>
      </div>
    </div>
  );
}

export default OnboardingForm;
