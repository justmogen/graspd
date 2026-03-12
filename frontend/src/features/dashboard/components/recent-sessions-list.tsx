/**
 * RecentSessionsList
 *
 * Compact list of the student's last N sessions. Each row shows:
 *   - Relative timestamp (Today / Yesterday / N days ago)
 *   - Session topic / subject
 *   - Mode badge (DEEP DIVE / QUICKFIRE)
 *   - Resume or Review CTA
 */

import { useNavigate } from '@tanstack/react-router';

import { cn } from '@/lib/cn';
import type { Session } from '@/lib/session-api';
import { subjectMeta, formatTimeAgo } from '../utils';

const MAX_VISIBLE = 4;

interface SessionRowProps {
  session: Session;
}

function SessionRow({ session }: SessionRowProps) {
  const navigate = useNavigate();
  const meta = subjectMeta(session.subject);
  const topic = session.activeSubStrandLabel ?? session.title ?? meta.label;
  const isActive = !session.endedAt;

  function handleAction() {
    void navigate({
      to: '/tutoring',
      search: isActive
        ? { sessionId: session.id, subject: session.subject }
        : { subject: session.subject, mode: session.mode },
    });
  }

  return (
    <div className="glass-card flex items-center justify-between p-4 transition-all hover:border-border-hover">
      <div className="flex items-center gap-4 min-w-0">
        {/* Relative time */}
        <p className="w-16 shrink-0 text-xs font-bold uppercase text-faint">
          {formatTimeAgo(session.createdAt)}
        </p>

        {/* Topic + badge */}
        <div className="min-w-0">
          <p className="truncate font-bold text-foreground">{topic}</p>
          <div className="mt-1 flex items-center gap-2">
            <span
              className={cn(
                'rounded-pill px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide',
                session.mode === 'deep_dive'
                  ? 'bg-primary-muted text-primary'
                  : 'bg-accent-coral-muted text-accent-coral',
              )}
            >
              {session.mode === 'deep_dive' ? 'Deep Dive' : 'Quickfire'}
            </span>
            <span className="text-[10px] text-faint">{meta.label}</span>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={handleAction}
        className={cn(
          'ml-4 shrink-0 rounded-lg px-4 py-2 text-xs font-bold transition-all',
          isActive
            ? 'bg-primary-muted text-primary hover:bg-primary hover:text-white'
            : 'border border-border bg-raised text-muted hover:bg-sunken',
        )}
      >
        {isActive ? 'Resume' : 'Review'}
      </button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────

interface RecentSessionsListProps {
  sessions: Session[];
  className?: string;
}

export function RecentSessionsList({ sessions, className }: RecentSessionsListProps) {
  const displayed = sessions.slice(0, MAX_VISIBLE);

  if (displayed.length === 0) return null;

  return (
    <section className={className}>
      <h3 className="font-display mb-6 text-lg font-bold text-foreground">Recent Sessions</h3>
      <div className="space-y-3">
        {displayed.map((s) => (
          <SessionRow key={s.id} session={s} />
        ))}
      </div>
    </section>
  );
}
