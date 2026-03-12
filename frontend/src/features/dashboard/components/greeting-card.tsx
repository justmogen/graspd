/**
 * GreetingCard
 *
 * Hero card (left, ~60% width). Shows a personalised greeting, the last
 * session topic, and a CTA to resume or start a new session.
 */

import { Link, useNavigate } from '@tanstack/react-router';

import type { Session } from '@/lib/session-api';
import { getGreeting, subjectMeta, formatTimeAgo } from '../utils';

interface GreetingCardProps {
  firstName?: string;
  lastSession?: Session | null;
}

export function GreetingCard({ firstName, lastSession }: GreetingCardProps) {
  const navigate = useNavigate();
  const meta = lastSession ? subjectMeta(lastSession.subject) : null;
  const topic = lastSession?.activeSubStrandLabel ?? lastSession?.title ?? meta?.label ?? null;

  function handleResume() {
    if (!lastSession) return;
    const isActive = !lastSession.endedAt;
    void navigate({
      to: '/tutoring',
      search: isActive
        ? { sessionId: lastSession.id, subject: lastSession.subject }
        : { subject: lastSession.subject, mode: lastSession.mode },
    });
  }

  return (
    <div className="glass-card relative flex min-h-56 flex-col justify-between overflow-hidden p-8">
      {/* Decorative gradient blob */}
      <div
        aria-hidden
        className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-primary/5 blur-3xl"
      />

      {/* Content */}
      <div className="relative z-10">
        <h2 className="font-display text-3xl font-bold text-foreground">
          {getGreeting()}, {firstName ?? 'there'} 👋
        </h2>
        <p className="mt-2 font-medium text-muted">Ready to pick up where you left off?</p>

        {lastSession && topic && (
          <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-faint">
            <span className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-base">history</span>
              Last session:&nbsp;
              <strong className="text-foreground">{topic}</strong>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-base">schedule</span>
              {formatTimeAgo(lastSession.createdAt)}
            </span>
          </div>
        )}
      </div>

      {/* CTA */}
      <div className="relative z-10 mt-6">
        {lastSession ? (
          <button
            type="button"
            onClick={handleResume}
            className="animated-border-btn-primary flex items-center gap-2 px-6 py-3 text-sm font-bold"
          >
            <span className="material-symbols-outlined">play_circle</span>
            Resume Last Session
          </button>
        ) : (
          <Link to="/sessionConfig">
            <span className="animated-border-btn-primary flex items-center gap-2 px-6 py-3 text-sm font-bold">
              <span className="material-symbols-outlined">add</span>
              Start Your First Session
            </span>
          </Link>
        )}
      </div>

      {/* Decorative background icon */}
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-0 right-0 flex h-full w-1/3 items-end justify-end opacity-[0.04]"
      >
        <span className="material-symbols-outlined translate-x-10 translate-y-10 text-[160px]">
          school
        </span>
      </div>
    </div>
  );
}
