import { useNavigate } from '@tanstack/react-router';
import { cn } from '@/lib/cn';
import type { Session } from '@/lib/session-api';
import { subjectMeta, formatTimeAgo } from '../utils';
import { EmptyState } from '@/components/ui/empty-state';

const MAX_VISIBLE = 4;

interface SessionRowProps {
  session: Session;
}

function SessionRow({ session }: SessionRowProps) {
  const navigate = useNavigate();
  const meta = subjectMeta(session.subject);
  // Prefer AI-generated title over sub-strand label for unique session names
  const topic = session.title ?? session.activeSubStrandLabel ?? meta.label;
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
    <div className="group flex items-center justify-between p-4 sm:p-5 transition-all duration-300 rounded-[20px] hover:bg-raised hover:shadow-lg hover:-translate-y-0.5 border border-transparent hover:border-border">
      <div className="flex items-center gap-4 sm:gap-6 min-w-0">
        {/* Subject icon */}
        <div
          className={cn(
            'hidden sm:flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl shadow-sm transition-transform duration-300 group-hover:scale-110',
            meta.bg,
            meta.text,
          )}
        >
          <span className="material-symbols-outlined text-2xl">{meta.icon}</span>
        </div>

        {/* Info */}
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-bold text-foreground tracking-tight">{topic}</p>
          <div className="mt-1.5 flex items-center gap-2.5 flex-wrap">
            <span
              className={cn(
                'rounded-lg px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider',
                session.mode === 'deep_dive'
                  ? 'bg-primary/15 text-primary'
                  : 'bg-accent-coral/15 text-accent-coral',
              )}
            >
              {session.mode === 'deep_dive' ? 'Deep Dive' : 'Quickfire'}
            </span>
            <span className="text-xs font-medium text-muted flex items-center gap-1.5">
              <span className="w-1 h-1 rounded-full bg-border" />
              {meta.label}
              <span className="w-1 h-1 rounded-full bg-border" />
              {formatTimeAgo(session.createdAt)}
            </span>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={handleAction}
        className={cn(
          'ml-4 shrink-0 rounded-xl px-5 py-2.5 text-sm font-bold transition-all shadow-sm active:scale-95',
          isActive
            ? 'bg-primary/10 text-primary hover:bg-primary hover:text-white'
            : 'bg-surface border border-border text-foreground hover:bg-raised hover:border-border-hover',
        )}
      >
        {isActive ? 'Resume' : 'Review'}
      </button>
    </div>
  );
}

interface RecentSessionsListProps {
  sessions: Session[];
  className?: string;
}

export function RecentSessionsList({ sessions, className }: RecentSessionsListProps) {
  const displayed = sessions.slice(0, MAX_VISIBLE);

  if (displayed.length === 0) {
    return (
      <EmptyState
        icon="history"
        title="No recent sessions"
        description="Start a tutoring session to see your history here."
      />
    );
  }

  return (
    <div className={cn('space-y-2', className)}>
      {displayed.map((s) => (
        <SessionRow key={s.id} session={s} />
      ))}
    </div>
  );
}
