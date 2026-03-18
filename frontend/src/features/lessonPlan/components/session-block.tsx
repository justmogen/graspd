/**
 * SessionBlock — event card for the weekly calendar grid.
 *
 * default variant  — full card with subject label, title, duration, planType icon
 * compact variant  — single-line chip for overflow popovers / unscheduled strip
 */

import { cn } from '@/lib/cn';
import { getSubjectColor } from '../data';
import { PLAN_TYPE_ICON } from './plan-dialog-config';
import type { ScheduledSession } from '../types';

interface SessionBlockProps {
  session: ScheduledSession;
  onClick?: (session: ScheduledSession) => void;
  variant?: 'default' | 'compact';
}

export function SessionBlock({ session, onClick, variant = 'default' }: SessionBlockProps) {
  const color = getSubjectColor(session.subject);
  const isDone = session.status === 'completed';
  const typeIcon = PLAN_TYPE_ICON[session.planType] ?? 'school';

  if (variant === 'compact') {
    return (
      <button
        type="button"
        onClick={() => onClick?.(session)}
        title={session.title}
        className={cn(
          'group flex w-full shrink-0 items-center gap-1.5 rounded-md border-l-[3px] px-2.5 py-1.5 text-left',
          'transition-all hover:brightness-95 active:scale-[0.97]',
          color.border,
          color.bg,
          isDone && 'opacity-50',
        )}
      >
        <span
          className={cn('material-symbols-outlined shrink-0 text-[11px]', color.text)}
          style={{ fontVariationSettings: "'FILL' 1" }}
        >
          {typeIcon}
        </span>
        <span
          className={cn(
            'min-w-0 flex-1 truncate text-[11px] font-semibold text-foreground',
            isDone && 'line-through opacity-70',
          )}
        >
          {session.title}
        </span>
        <span className="shrink-0 text-[10px] text-faint">{session.durationMinutes}m</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onClick?.(session)}
      className={cn(
        'group w-full rounded-md border-l-[3px] px-2.5 py-2 text-left',
        'transition-all hover:brightness-95 hover:shadow-sm active:scale-[0.98]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
        color.border,
        color.bg,
        isDone && 'opacity-55',
      )}
    >
      {/* Top row: subject label + plan type icon + done check */}
      <div className="mb-0.5 flex items-center gap-1">
        <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', color.dot)} />
        <span className={cn('truncate text-[10px] font-bold uppercase tracking-wide', color.text)}>
          {color.label}
        </span>
        <span
          className={cn(
            'material-symbols-outlined ml-auto shrink-0 text-[11px]',
            isDone ? 'text-accent-green' : color.text,
          )}
          style={{ fontVariationSettings: `'FILL' ${isDone ? 1 : 0}` }}
        >
          {isDone ? 'check_circle' : typeIcon}
        </span>
      </div>

      {/* Title */}
      <p
        className={cn(
          'line-clamp-2 text-[11px] font-semibold leading-tight text-foreground',
          isDone && 'line-through opacity-70',
        )}
      >
        {session.title}
      </p>

      {/* Duration */}
      <p className="mt-1 text-[10px] text-faint">{session.durationMinutes} min</p>
    </button>
  );
}
