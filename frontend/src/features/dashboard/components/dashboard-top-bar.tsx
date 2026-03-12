/**
 * DashboardTopBar
 *
 * Sticky top header shown on all dashboard views. Contains:
 *   - Page title (left)
 *   - Search bar (center)
 *   - Streak badge + notifications (right)
 *   - User initials avatar linking to /profile (far right)
 */

import { cn } from '@/lib/cn';
import { ProfileDropdownButton } from './profile-dropdown-button';
import { useProfile } from '@/features/profile/hooks/useProfile';

const PLAN_LABELS: Record<string, string> = {
  admin: 'Admin',
  student: 'Free',
};

interface DashboardTopBarProps {
  firstName?: string;
  lastName?: string;
  /** Consecutive-day study streak; hides badge when 0. */
  streak: number;
}

export function DashboardTopBar({ firstName, lastName, streak }: DashboardTopBarProps) {
  const { data: profile } = useProfile();
  const planLabel = profile ? (PLAN_LABELS[profile.role] ?? 'Free') : 'Free';

  return (
    <header className="flex h-16 shrink-0 items-center gap-4 px-6">
      {/* Page title */}
      <h1 className="font-display shrink-0 text-xl font-bold text-foreground">Dashboard</h1>

      {/* Search */}
      <div className="mx-6 flex-1 max-w-md">
        <div className="group relative">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-lg text-faint transition-colors group-focus-within:text-primary">
            search
          </span>
          <input
            type="text"
            placeholder="Search resources, topics, or sessions…"
            className={cn(
              'h-10 w-full rounded-lg border border-border bg-surface pl-10 pr-4 shadow-sm',
              'text-sm text-foreground placeholder:text-faint',
              'transition-all focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20',
            )}
          />
        </div>
      </div>

      {/* Right cluster */}
      <div className="ml-auto flex items-center gap-3">
        {/* Streak badge */}
        {streak > 0 && (
          <div className="flex items-center gap-1.5 rounded-pill border border-accent-coral/40 bg-accent-coral/10 px-3 py-1.5 text-accent-coral backdrop-blur-sm">
            <span className="material-symbols-outlined text-lg leading-none">
              local_fire_department
            </span>
            <span className="text-sm font-bold">{streak} Days</span>
          </div>
        )}

        {/* Notifications */}
        <button
          type="button"
          aria-label="Notifications"
          className="relative flex h-9 w-9 items-center justify-center rounded-xl text-muted transition-all hover:bg-background/40 hover:text-foreground"
        >
          <span className="material-symbols-outlined">notifications</span>
          <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-accent-coral ring-2 ring-background" />
        </button>

        {/* Divider */}
        <div className="h-7 w-px bg-border" />

        {/* User info + avatar dropdown */}
        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-xs font-bold leading-tight text-foreground">
              {firstName} {lastName}
            </p>
            <p className="text-[10px] uppercase tracking-wider text-faint">{planLabel}</p>
          </div>

          <ProfileDropdownButton size="md" />
        </div>
      </div>
    </header>
  );
}
