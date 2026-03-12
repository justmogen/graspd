/**
 * WeeklyPlanCard
 *
 * Right-column card showing today's activity and upcoming session slots
 * derived from the student's recent history. When there are no sessions,
 * shows a simple "Plan your week" empty state.
 */

import { useNavigate } from '@tanstack/react-router';

import { cn } from '@/lib/cn';
import type { Session } from '@/lib/session-api';
import { isSameDay, subjectMeta } from '../utils';

interface PlanItem {
  time: string;
  period: 'AM' | 'PM';
  label: string;
  sub: string;
  variant: 'upcoming' | 'done' | 'later';
}

function PlanRow({ item }: { item: PlanItem }) {
  const variantClass = {
    upcoming: 'border-l-4 border-primary bg-primary/5',
    done: 'border-l-4 border-border bg-raised opacity-60',
    later: 'border-l-4 border-accent-coral bg-accent-coral/5',
  }[item.variant];

  return (
    <div className="flex gap-4">
      {/* Time */}
      <div className="w-10 shrink-0 text-center">
        <p className="text-xs font-bold text-faint">{item.time}</p>
        <p className="text-[10px] font-bold uppercase text-faint/60">{item.period}</p>
      </div>
      {/* Content */}
      <div className={cn('flex-1 rounded-r-lg p-3', variantClass)}>
        <p
          className={cn(
            'text-xs font-bold text-foreground',
            item.variant === 'done' && 'line-through',
          )}
        >
          {item.label}
        </p>
        <p className="text-[10px] text-faint">{item.sub}</p>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────

interface WeeklyPlanCardProps {
  sessions: Session[];
}

export function WeeklyPlanCard({ sessions }: WeeklyPlanCardProps) {
  const navigate = useNavigate();
  const today = new Date();

  const todaysSessions = sessions.filter((s) => isSameDay(new Date(s.createdAt), today));

  // Build plan items from actual today data + a fixed "next session" slot
  const planItems: PlanItem[] = [];

  todaysSessions.slice(0, 2).forEach((s) => {
    const date = new Date(s.createdAt);
    const h = date.getHours();
    const meta = subjectMeta(s.subject);
    const topic = s.activeSubStrandLabel ?? s.title ?? meta.label;
    planItems.push({
      time: String(h % 12 || 12).padStart(2, '0'),
      period: h < 12 ? 'AM' : 'PM',
      label: topic,
      sub: s.endedAt
        ? `Completed ${date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`
        : `${meta.label} · In progress`,
      variant: s.endedAt ? 'done' : 'upcoming',
    });
  });

  // Always add a "next session" prompt
  planItems.push({
    time: '--',
    period: 'PM',
    label: 'Next Session',
    sub: 'Tap to schedule',
    variant: 'later',
  });

  return (
    <div className="glass-card p-6">
      <h3 className="font-display mb-6 flex items-center justify-between font-bold text-foreground">
        Today&apos;s Activity
        <button
          type="button"
          onClick={() => void navigate({ to: '/sessionConfig' })}
          aria-label="Add session"
          className="flex h-7 w-7 items-center justify-center rounded-lg text-faint transition-colors hover:bg-raised hover:text-foreground"
        >
          <span className="material-symbols-outlined text-xl">add</span>
        </button>
      </h3>

      <div className="space-y-4">
        {planItems.map((item, i) => (
          <PlanRow key={i} item={item} />
        ))}
      </div>
    </div>
  );
}
