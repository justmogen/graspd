// Onboarding multi-step form — identity, grade, goals, success.
// Full-page layout rendered over MeshGradientBackground injected by the route.

import { AnimatePresence, motion } from 'framer-motion';
import { Lock, Sparkles } from 'lucide-react';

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
        <span className="text-xl font-black tabular-nums text-primary sm:text-2xl">{pct}%</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-sunken">
        <div
          className="h-full rounded-full transition-all duration-700 ease-out bg-gradient-to-r from-primary via-accent-blue to-primary"
          style={{ width: `${pct}%` }}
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
    <div className="relative z-10 flex min-h-screen flex-col">
      {/* ── Floating header ── */}
      <header className="flex items-center justify-between px-6 py-5 sm:px-10 lg:px-20">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary shadow-glow">
            <Sparkles size={16} className="text-white" />
          </div>
          <span className="gradient-text text-xl font-bold tracking-tight">Graspd</span>
        </div>
        {isProgressStep(step) && (
          <span className="text-xs font-semibold text-muted">
            {STEP_ORDER.indexOf(step) + 1}&thinsp;/&thinsp;{STEP_ORDER.length}
          </span>
        )}
      </header>

      {/* ── Main content ── */}
      <main className="flex flex-1 flex-col items-center justify-start px-4 py-8 sm:justify-center sm:px-6 sm:py-12">
        <div className="w-full max-w-4xl">
          {/* Progress bar — all steps except success */}
          {isProgressStep(step) && (
            <div className="mb-6 sm:mb-8">
              <ProgressBar step={step} />
            </div>
          )}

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

        {/* Footer links */}
        {showFooter && (
          <footer className="mt-6 flex flex-col items-center justify-between gap-2 px-2 sm:flex-row sm:gap-6">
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
      </main>
    </div>
  );
}
