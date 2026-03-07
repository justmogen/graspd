//when onboarding complete, show success message and animated loading dots while workspace is being initialised

import { CheckCircle2 } from 'lucide-react';

import { useOnboardingStore } from '../store/useOnboardingStore';

// ─── Component ────────────────────────────────────────────────────────────────

export function SuccessPage() {
  const firstName = useOnboardingStore((s) => s.identity.firstName);

  return (
    <div className="flex flex-col items-center justify-center gap-6 py-8 text-center">
      {/* Check icon */}
      <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-primary/30 bg-primary-muted">
        <CheckCircle2 size={40} className="text-primary" />
      </div>

      {/* Copy */}
      <div>
        <h2 className="gradient-text mb-2 text-3xl font-black">
          You&apos;re all set{firstName ? `, ${firstName}` : ''}!
        </h2>
        <p className="text-base text-muted">
          Your workspace is being initialised. This only takes a moment.
        </p>
      </div>

      {/* Animated loading dots */}
      <div className="mt-2 flex gap-1.5">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-2 w-2 rounded-full bg-primary"
            style={{ animation: `typing-dot 1.2s ease-in-out ${i * 0.2}s infinite` }}
          />
        ))}
      </div>
    </div>
  );
}
