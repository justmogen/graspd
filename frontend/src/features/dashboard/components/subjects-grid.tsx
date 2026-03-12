/**
 * SubjectsGrid
 *
 * 2×2 grid of the student's most-practiced subjects.
 * Falls back to a "Start exploring subjects" state when there is no history.
 */

import { useNavigate } from '@tanstack/react-router';

import { cn } from '@/lib/cn';
import type { Session } from '@/lib/session-api';
import { subjectMeta } from '../utils';

interface SubjectCardProps {
  subject: string;
  sessionCount: number;
  chapterCount: string;
}

function SubjectCard({ subject, sessionCount, chapterCount }: SubjectCardProps) {
  const navigate = useNavigate();
  const meta = subjectMeta(subject);

  function handleClick() {
    void navigate({ to: '/tutoring', search: { subject } });
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="glass-card flex cursor-pointer items-center justify-between p-5 transition-all hover:border-primary/40 text-left w-full"
    >
      {/* Left: icon + info */}
      <div className="flex items-center gap-4">
        <div className={cn('flex h-12 w-12 items-center justify-center rounded-lg', meta.bg)}>
          <span className={cn('material-symbols-outlined', meta.text)}>{meta.icon}</span>
        </div>
        <div>
          <p className="font-bold text-foreground">{meta.label}</p>
          <p className="text-xs text-faint">
            {chapterCount} · {sessionCount} session{sessionCount !== 1 ? 's' : ''}
          </p>
        </div>
      </div>
    </button>
  );
}

//

interface SubjectsGridProps {
  sessions: Session[];
  className?: string;
}

export function SubjectsGrid({ sessions, className }: SubjectsGridProps) {
  const navigate = useNavigate();

  // Compute session counts per subject
  const counts = sessions.reduce<Record<string, number>>((acc, s) => {
    acc[s.subject] = (acc[s.subject] ?? 0) + 1;
    return acc;
  }, {});

  // Top 4 subjects by session count
  const top4 = Object.entries(counts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 4);

  if (top4.length === 0) {
    return (
      <section className={className}>
        <div className="mb-6 flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-foreground">Your Subjects</h3>
        </div>
        <div className="glass-card flex flex-col items-center justify-center gap-3 p-8 text-center">
          <span className="material-symbols-outlined text-4xl text-faint">menu_book</span>
          <p className="text-sm font-medium text-muted">
            Complete a session to track your subject progress.
          </p>
          <button
            type="button"
            onClick={() => void navigate({ to: '/sessionConfig' })}
            className="animated-border-btn-primary mt-2 px-4 py-2 text-sm font-bold"
          >
            Start a Session
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className={className}>
      <div className="mb-6 flex items-center justify-between">
        <h3 className="font-display text-lg font-bold text-foreground">Your Subjects</h3>
        <button
          type="button"
          onClick={() => void navigate({ to: '/tutoring' })}
          className="text-sm font-bold text-primary hover:underline"
        >
          View All
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-4">
        {top4.map(([subject, count]) => (
          <SubjectCard
            key={subject}
            subject={subject}
            sessionCount={count}
            chapterCount={`${count} session${count !== 1 ? 's' : ''}`}
          />
        ))}
      </div>
    </section>
  );
}
