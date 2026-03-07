//handles the the three onboarding sequence steps (identity, grade, goals) and the progress bar.

import { AnimatePresence, motion } from 'framer-motion';
import { Lock } from 'lucide-react';

import { GlassCard } from '@/components/ui/glass-card';
import { TopBar } from '@/components/ui/top-bar';

import type { OnboardingStep } from '../store/useOnboardingStore';
import { useOnboardingStore } from '../store/useOnboardingStore';
import { STEP_LABELS, STEP_ORDER, type ProgressStep } from './data';
import { GradePage } from './GradePage';
import { GoalsPage } from './GoalsPage';
import { IdentityPage } from './IdentityPage';
import { SuccessPage } from './SuccessPage';

// ─── Type guard ───────────────────────────────────────────────────────────────

function isProgressStep(s: OnboardingStep): s is ProgressStep {
  return (STEP_ORDER as readonly string[]).includes(s);
}

// ─── Progress bar ─────────────────────────────────────────────────────────────

function ProgressBar({ step }: { step: ProgressStep }) {
  const idx = STEP_ORDER.indexOf(step);
  const total = STEP_ORDER.length;
  const pct = Math.round(((idx + 1) / total) * 100);

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-primary">
            Step {idx + 1} of {total}
          </p>
          <p className="mt-0.5 text-sm font-semibold text-muted">{STEP_LABELS[step]}</p>
        </div>
        <span className="text-2xl font-black tabular-nums text-primary">{pct}%</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-sunken">
        <div
          className="progress-bar-fill h-full rounded-full transition-all duration-700 ease-out"
          style={{ '--progress-pct': `${pct}%` } as React.CSSProperties}
        />
      </div>
    </div>
  );
}

// ─── Page transition config ───────────────────────────────────────────────────

const pageVariants = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
};

const pageTransition = { duration: 0.25, ease: [0.16, 1, 0.3, 1] as const };

// ─── Main component ───────────────────────────────────────────────────────────

export function OnboardingForm() {
  const step = useOnboardingStore((s) => s.step);
  const showFooter = step !== 'success';

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Subtle ambient gradient overlay */}
      <div aria-hidden className="onboarding-overlay pointer-events-none fixed inset-0" />

      {/* Header */}
      <TopBar />

      {/* Main content */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-lg">
          <GlassCard className="p-8 sm:p-10">
            <div className="flex flex-col gap-7">
              {/* Progress — only during form steps */}
              {isProgressStep(step) && <ProgressBar step={step} />}

              {/* Animated step content */}
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={step}
                  variants={pageVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  transition={pageTransition}
                >
                  {step === 'identity' && <IdentityPage />}
                  {step === 'grade' && <GradePage />}
                  {step === 'goals' && <GoalsPage />}
                  {step === 'success' && <SuccessPage />}
                </motion.div>
              </AnimatePresence>
            </div>
          </GlassCard>

          {/* Footer links */}
          {showFooter && (
            <footer className="mt-5 flex flex-col items-center justify-between gap-2 px-2 sm:flex-row">
              <p className="flex items-center gap-1.5 text-xs text-faint">
                <Lock size={12} />
                Your data is encrypted and never shared.
              </p>
              <div className="flex gap-4">
                <button
                  type="button"
                  className="text-xs text-faint transition-colors hover:text-muted"
                >
                  Privacy Policy
                </button>
                <button
                  type="button"
                  className="text-xs text-faint transition-colors hover:text-muted"
                >
                  Terms of Service
                </button>
              </div>
            </footer>
          )}
        </div>
      </main>
    </div>
  );
}
