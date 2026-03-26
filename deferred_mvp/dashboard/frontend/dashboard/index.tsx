import { Link, useNavigate } from '@tanstack/react-router';

import { cn } from '@/lib/cn';
import { useUserStore } from '@/stores/user-store';
import { useRecentSessions } from './hooks/use-recent-sessions';
import { getGreeting, subjectMeta, formatTimeAgo } from './utils';
import type { Session } from '@/lib/session-api';

import { AppNavRail } from '@/components/shared/app-nav-rail';
import { QuickStartRow } from './components/quick-start-row';
import { RecentSessionsList } from './components/recent-sessions-list';
import { Skeleton } from '@/components/ui/skeleton';

// ── Continue card — shown when there is a recent session ──

/** Strip CBC strand number prefix: "2.1 Fractions" → "Fractions" */
function stripStrandPrefix(label: string): string {
  return label.replace(/^\d+(\.\d+)*\s+/, '');
}

function ContinueCard({ session }: { session: Session }) {
  const navigate = useNavigate();
  const meta = subjectMeta(session.subject);
  const rawTopic = session.activeSubStrandLabel ?? session.title ?? meta.label;
  const topic = stripStrandPrefix(rawTopic);
  const isActive = !session.endedAt;

  const subtitle = isActive
    ? 'Your session is still open — jump back in'
    : 'Continue exploring this topic';

  function handleResume() {
    void navigate({
      to: '/tutoring',
      search: isActive
        ? { sessionId: session.id, subject: session.subject }
        : { subject: session.subject, mode: session.mode },
    });
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleResume}
      onKeyDown={(e) => e.key === 'Enter' && handleResume()}
      className="glass-card group relative flex min-h-32.5 cursor-pointer items-center gap-5 overflow-hidden rounded-3xl p-6 sm:p-8 transition-all duration-300 hover:border-primary/40 hover:shadow-xl hover:shadow-primary/5 active:scale-[0.99]"
    >
      {/* Subtle subject-colour wash on the far right */}
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute right-0 top-0 h-full w-2/5 opacity-[0.05]',
          meta.bg,
        )}
      />

      {/* Subject icon */}
      <div
        className={cn(
          'flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl shadow-md transition-transform duration-300 group-hover:scale-110',
          meta.bg,
          meta.text,
        )}
      >
        <span className="material-symbols-outlined text-3xl">{meta.icon}</span>
      </div>

      {/* Text hierarchy */}
      <div className="relative z-10 min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase tracking-widest text-faint">{meta.label}</p>
        <p className="mt-1 truncate text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          {topic}
        </p>
        <p className="mt-1 text-sm text-muted">{subtitle}</p>
        <p className="mt-1 text-xs text-faint">{formatTimeAgo(session.createdAt)}</p>
      </div>

      {/* CTA */}
      <span
        className={cn(
          'relative z-10 shrink-0 rounded-xl px-5 py-2.5 text-sm font-bold shadow-sm transition-all',
          'bg-primary/10 text-primary group-hover:bg-primary group-hover:text-white',
        )}
      >
        {isActive ? 'Resume' : 'Continue'}
      </span>
    </div>
  );
}

// ── Loading skeleton ──

function SkeletonBlock({ className }: { className?: string }) {
  return <Skeleton className={cn('rounded-3xl bg-border/20', className)} />;
}

// ── Page ──

export default function DashboardPage() {
  const firstName = useUserStore((s) => s.firstName);

  const { data: sessions = [], isLoading } = useRecentSessions(20);
  const lastSession = sessions[0] ?? null;

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <AppNavRail active="dashboard" className="hidden lg:flex" />

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto scrollbar-thin">
        <div className="mx-auto w-full max-w-5xl space-y-10 p-4 pt-8 md:space-y-12 md:p-8 lg:p-10 pb-20">
          {isLoading ? (
            <>
              <div className="space-y-3">
                <SkeletonBlock className="h-12 w-64 rounded-2xl" />
                <SkeletonBlock className="h-6 w-48 rounded-xl" />
              </div>
              <SkeletonBlock className="h-24 rounded-3xl" />
              <div className="grid gap-4 sm:grid-cols-3">
                {[1, 2, 3].map((k) => (
                  <SkeletonBlock key={k} className="h-32" />
                ))}
              </div>
              <div className="space-y-4">
                {[1, 2, 3].map((k) => (
                  <SkeletonBlock key={k} className="h-20" />
                ))}
              </div>
            </>
          ) : (
            <>
              {/* ── Greeting ── */}
              <div className="animate-[fade-in-up_0.4s_ease-out_both] flex flex-col gap-2.5">
                <h1 className="font-display text-4xl font-bold tracking-tight text-foreground md:text-5xl">
                  {getGreeting()}, <span className="text-primary">{firstName ?? 'there'}</span>
                </h1>
                <p className="text-base text-muted sm:text-lg max-w-2xl font-medium">
                  {lastSession
                    ? 'Pick up where you left off, or start something new.'
                    : 'Choose a subject and start learning with AI.'}
                </p>
              </div>

              {/* ── Continue card ── */}
              {lastSession && (
                <div className="animate-[fade-in-up_0.4s_ease-out_0.05s_both]">
                  <ContinueCard session={lastSession} />
                </div>
              )}

              {/* ── No sessions yet → first-time CTA ── */}
              {!lastSession && (
                <Link
                  to="/sessionConfig"
                  className="glass-card group flex animate-[fade-in-up_0.4s_ease-out_0.05s_both] items-center gap-5 p-6 rounded-3xl transition-all hover:border-primary/40 hover:shadow-xl hover:shadow-primary/5 active:scale-[0.99]"
                >
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <span className="material-symbols-outlined text-3xl transition-transform group-hover:scale-110 group-hover:rotate-90 duration-300">
                      add
                    </span>
                  </div>
                  <div className="pl-2">
                    <p className="text-lg font-bold text-foreground tracking-tight">
                      Start your first session
                    </p>
                    <p className="text-sm text-muted mt-0.5 font-medium">
                      Pick a subject and grade to begin
                    </p>
                  </div>
                </Link>
              )}

              {/* ── Quick actions grid ── */}
              <section className="animate-[fade-in-up_0.4s_ease-out_0.1s_both]">
                <div className="flex items-center justify-between mb-5 px-1">
                  <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary text-2xl">bolt</span>
                    Quick Start
                  </h2>
                </div>
                <div className="rounded-[32px] bg-raised border border-border p-2 sm:p-5 backdrop-blur-xl shadow-sm">
                  <QuickStartRow />
                </div>
              </section>

              {/* ── Recent sessions ── */}
              <section className="animate-[fade-in-up_0.4s_ease-out_0.15s_both]">
                <div className="flex items-center justify-between mb-6 px-1">
                  <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
                    <span className="material-symbols-outlined text-muted text-2xl">history</span>
                    Recent Activity
                  </h2>
                  <Link
                    to="/plan"
                    className="text-sm font-semibold text-primary hover:text-primary/80 transition-colors"
                  >
                    View Plan
                  </Link>
                </div>
                <div className="bg-raised rounded-[32px] border border-border p-2 sm:p-5 backdrop-blur-sm">
                  <RecentSessionsList sessions={sessions} />
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
