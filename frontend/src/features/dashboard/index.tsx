/**
 * DashboardPage
 *
 * Full-page layout matching the new design spec:
 *
 *  ┌─────────────────────────────────────────────────────────────┐
 *  │  DashboardSidebar (w-16, fixed left)                        │
 *  │  ┌───────────────────────────────────────────────────────┐  │
 *  │  │  DashboardTopBar  [Title | Search | Streak | Profile] │  │
 *  │  ├───────────────────────────────────────────────────────┤  │
 *  │  │  SCROLLABLE CONTENT                                   │  │
 *  │  │  ┌────────────────────────┐ ┌────────────────────┐   │  │
 *  │  │  │  GreetingCard  (60%)   │ │ WeeklyStreakCard    │   │  │
 *  │  │  └────────────────────────┘ └────────────────────┘   │  │
 *  │  │  QuickStartRow ──────────────────────────────────     │  │
 *  │  │  ┌──────────────────────────────┐ ┌──────────────┐   │  │
 *  │  │  │  LEFT COLUMN (65%)           │ │ RIGHT (35%)  │   │  │
 *  │  │  │  SubjectsGrid                │ │ WeeklyPlan   │   │  │
 *  │  │  │  RecentSessionsList          │ │ Achievements │   │  │
 *  │  │  │  PerformanceInsights         │ │ AiAssistant  │   │  │
 *  │  │  └──────────────────────────────┘ └──────────────┘   │  │
 *  │  └───────────────────────────────────────────────────────┘  │
 *  └─────────────────────────────────────────────────────────────┘
 */

import { Sparkles } from 'lucide-react';
import { Link } from '@tanstack/react-router';

import { useUserStore } from '@/stores/user-store';
import { useRecentSessions } from './hooks/use-recent-sessions';
import { computeStreak } from './utils';

import { DashboardSidebar } from './components/dashboard-sidebar';
import { DashboardTopBar } from './components/dashboard-top-bar';
import { ProfileDropdownButton } from './components/profile-dropdown-button';
import { GreetingCard } from './components/greeting-card';
import { WeeklyStreakCard } from './components/weekly-streak-card';
import { QuickStartRow } from './components/quick-start-row';
import { SubjectsGrid } from './components/subjects-grid';
import { RecentSessionsList } from './components/recent-sessions-list';
import { PerformanceInsights } from './components/performance-insights';
import { WeeklyPlanCard } from './components/weekly-plan-card';
import { AchievementsRow } from './components/achievements-row';
import { AiAssistantCard } from './components/ai-assistant-card';

// Loading skeleton

function SkeletonBlock({ className }: { className?: string }) {
  return (
    <div className={`glass-card animate-pulse ${className ?? ''}`}>
      <div className="h-full w-full rounded-[24px] bg-border/30" />
    </div>
  );
}

// Component

export default function DashboardPage() {
  const firstName = useUserStore((s) => s.firstName);
  const lastName = useUserStore((s) => s.lastName);

  const { data: sessions = [], isLoading } = useRecentSessions(20);
  const streak = computeStreak(sessions);
  const lastSession = sessions[0] ?? null;

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar — settings at bottom, no profile avatar */}
      <DashboardSidebar />

      <main className="flex flex-1 flex-col overflow-hidden">
        {/* ── Mobile nav bar (visible below md) ── */}
        <div className="flex items-center justify-between border-b border-border bg-surface/80 px-4 py-3 backdrop-blur-sm md:hidden">
          <Link to="/dashboard" aria-label="Home">
            <div className="gradient-primary flex h-8 w-8 items-center justify-center rounded-xl shadow-(--shadow-glow)">
              <Sparkles size={15} className="text-white" />
            </div>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              to="/settings"
              className="flex h-8 w-8 items-center justify-center rounded-xl text-muted transition-colors hover:bg-raised hover:text-foreground"
            >
              <span className="material-symbols-outlined text-xl">settings</span>
            </Link>
            <ProfileDropdownButton size="sm" />
          </div>
        </div>

        {/* ── Top bar (md+) — profile at far right ── */}
        <div className="hidden md:block">
          <DashboardTopBar
            firstName={firstName ?? undefined}
            lastName={lastName ?? undefined}
            streak={streak}
          />
        </div>

        {/* ── Scrollable content ── */}
        <div className="flex-1 overflow-y-auto scrollbar-thin">
          <div className="w-full space-y-4 p-3 md:space-y-5 md:p-4 lg:p-5 xl:space-y-6 xl:p-6">
            {isLoading ? (
              /* Loading skeletons */
              <>
                <div className="flex gap-8">
                  <SkeletonBlock className="min-h-56 flex-3 p-0" />
                  <SkeletonBlock className="min-h-56 flex-2 p-0" />
                </div>
                <div className="flex gap-4">
                  {[1, 2, 3, 4].map((k) => (
                    <SkeletonBlock key={k} className="min-h-48 min-w-64 flex-1 p-0" />
                  ))}
                </div>
              </>
            ) : (
              <>
                {/* ── Hero row ── */}
                <div className="flex flex-col gap-4 lg:flex-row">
                  <div className="flex-3">
                    <GreetingCard firstName={firstName ?? undefined} lastSession={lastSession} />
                  </div>
                  <div className="flex-2">
                    <WeeklyStreakCard sessions={sessions} />
                  </div>
                </div>

                {/* ── Quick start strip ── */}
                <QuickStartRow />

                {/* ── Main two-column grid ── */}
                <div className="flex flex-col gap-4 xl:flex-row">
                  {/* Left column — 70% */}
                  <div className="flex flex-col gap-4 xl:w-[70%]">
                    <SubjectsGrid sessions={sessions} />
                    <RecentSessionsList sessions={sessions} />
                    <PerformanceInsights sessions={sessions} />
                  </div>

                  {/* Right column — 30%, sticky on xl+ */}
                  <div className="xl:w-[30%]">
                    <div className="flex flex-col gap-4 xl:sticky xl:top-20">
                      <WeeklyPlanCard sessions={sessions} />
                      <AchievementsRow sessions={sessions} />
                      <AiAssistantCard lastSession={lastSession} />
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
