/**
 * QuickfirePage — Placeholder for the Quickfire practice mode.
 *
 * This will eventually house fast-paced question bursts
 * with timed rounds, streak tracking, and performance scoring.
 */

import { TopBar } from '@/components/ui/top-bar';
import { ProfileAvatar } from '@/features/profile';

export default function QuickfirePage() {
  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background">
      <TopBar
        center={
          <div className="hidden items-center gap-2 rounded-full bg-accent-coral-muted px-3 py-1 sm:flex">
            <span className="material-symbols-outlined text-sm text-accent-coral">bolt</span>
            <span className="text-xs font-semibold text-accent-coral">Quickfire Mode</span>
          </div>
        }
        right={<ProfileAvatar />}
      />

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
