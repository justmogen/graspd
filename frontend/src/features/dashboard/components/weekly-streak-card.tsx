/**
 * WeeklyStreakCard
 *
 * Right hero card (~40% width). Renders the current ISO week as a Mon→Sun
 * calendar strip, highlighting today and days with session activity. Footer
 * shows sessions-this-week count and current streak.
 */

import { cn } from '@/lib/cn';
import type { Session } from '@/lib/session-api';
import { getCurrentWeekDays, isSameDay, sessionsThisWeek, computeStreak } from '../utils';

const DAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const;

interface WeeklyStreakCardProps {
  sessions: Session[];
}

export function WeeklyStreakCard({ sessions }: WeeklyStreakCardProps) {
  const weekDays = getCurrentWeekDays();
  const today = new Date();
  const weeklyCount = sessionsThisWeek(sessions);
  const streak = computeStreak(sessions);

  const monthLabel = today.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="glass-card flex flex-col p-6">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <h3 className="font-display font-bold text-foreground">This Week</h3>
        <span className="rounded-md bg-primary-muted px-2 py-1 text-xs font-bold text-primary">
          {monthLabel}
        </span>
      </div>

      {/* Calendar strip */}
      <div className="mb-6 grid grid-cols-7 gap-2">
        {weekDays.map((day, i) => {
          const isToday = isSameDay(day, today);
          const hasActivity = sessions.some((s) => isSameDay(new Date(s.createdAt), day));
          const isFuture = day > today && !isToday;

          return (
            <div key={i} className="flex flex-col items-center gap-1">
              <span className="text-[10px] font-bold uppercase text-faint">{DAY_LABELS[i]}</span>
              <div
                className={cn(
                  'flex w-full aspect-square items-center justify-center rounded-lg text-xs font-bold transition-all',
                  isToday
                    ? 'bg-primary text-white shadow-(--shadow-glow)'
                    : hasActivity
                      ? 'bg-primary-muted text-primary'
                      : isFuture
                        ? 'border-2 border-border text-faint'
                        : 'border-2 border-border/50 text-faint/60',
                )}
              >
                {day.getDate()}
              </div>
            </div>
          );
        })}
      </div>

      {/* Stats row */}
      <div className="flex gap-3">
        <div className="flex flex-1 items-center gap-3 rounded-xl bg-raised px-4 py-3">
          <span className="material-symbols-outlined text-primary">schedule</span>
          <div>
            <p className="text-[10px] font-bold uppercase text-faint">Sessions</p>
            <p className="text-sm font-bold text-foreground">{weeklyCount} this week</p>
          </div>
        </div>

        <div className="flex flex-1 items-center gap-3 rounded-xl bg-raised px-4 py-3">
          <span className="material-symbols-outlined text-accent-coral">local_fire_department</span>
          <div>
            <p className="text-[10px] font-bold uppercase text-faint">Streak</p>
            <p className="text-sm font-bold text-foreground">
              {streak} {streak === 1 ? 'day' : 'days'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
