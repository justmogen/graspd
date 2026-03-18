/**
 * QuickfirePage — Placeholder for the Quickfire practice mode.
 *
 * This will eventually house fast-paced question bursts
 * with timed rounds, streak tracking, and performance scoring.
 */

import { NavBar } from '@/components/shared/nav-bar';

export default function QuickfirePage() {
  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background">
      <NavBar title="Quickfire Challenge" />

      <main className="flex flex-1 items-center justify-center p-6">
        <div className="flex flex-col items-center gap-6 text-center max-w-md">
          {/* Icon */}
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-accent-coral-muted border border-accent-coral/10">
            <span className="material-symbols-outlined text-4xl text-accent-coral">bolt</span>
          </div>

          {/* Title */}
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-foreground">Quickfire Mode</h1>
            <p className="text-base text-muted leading-relaxed">
              Fast-paced question bursts with timed rounds, streak tracking, and instant feedback.
            </p>
          </div>

          {/* Status badge */}
          <div className="flex items-center gap-2 rounded-full bg-warning-muted px-4 py-2">
            <span className="material-symbols-outlined text-sm text-warning">construction</span>
            <span className="text-sm font-semibold text-warning">Coming Soon</span>
          </div>

          <p className="text-sm text-faint">
            We&apos;re building an engaging rapid-fire quiz experience. Check back soon!
          </p>
        </div>
      </main>
    </div>
  );
}
