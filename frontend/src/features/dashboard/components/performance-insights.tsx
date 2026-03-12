/**
 * PerformanceInsights
 *
 * Three metric cards derived from session history:
 *   1. Completion Rate — ended sessions / total sessions × 100
 *   2. Day Streak      — consecutive days with ≥1 session
 *   3. Subjects Explored — unique subject count
 */

import { cn } from '@/lib/cn';
import type { Session } from '@/lib/session-api';
import { computeStreak, uniqueSubjectList } from '../utils';

interface MetricCardProps {
  icon: string;
  iconClass: string;
  label: string;
  value: string | number;
  sub?: string;
  bar?: number; // 0-100, renders a progress bar when defined
  miniChart?: number[]; // renders a tiny bar chart when defined
  note?: string;
}

function MetricCard({ icon, iconClass, label, value, sub, bar, miniChart, note }: MetricCardProps) {
  return (
    <div className="glass-card flex flex-col gap-4 p-6">
      <div className="flex items-center gap-3">
        <span className={cn('material-symbols-outlined', iconClass)}>{icon}</span>
        <p className="text-[10px] font-bold uppercase tracking-widest text-faint">{label}</p>
      </div>

      <div className="flex items-baseline gap-2">
        <p className="font-display text-2xl font-bold text-foreground">{value}</p>
        {sub && <p className="text-xs font-bold text-faint">{sub}</p>}
      </div>

      {bar !== undefined && (
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-raised">
          {/* progress-bar-fill reads --progress-pct CSS var (see components.css) */}
          <div
            className="progress-bar-fill h-full rounded-full transition-all duration-700"
            style={
              { '--progress-pct': `${Math.max(0, Math.min(100, bar))}%` } as React.CSSProperties
            }
          />
        </div>
      )}

      {miniChart && (
        <div className="flex h-8 items-end gap-1">
          {miniChart.map((pct, i) => (
            <div
              key={i}
              className="flex-1 rounded-t bg-raised"
              style={{ '--h': `${pct}%`, height: 'var(--h)' } as React.CSSProperties}
            />
          ))}
        </div>
      )}

      {note && <p className="text-[10px] italic text-faint">{note}</p>}
    </div>
  );
}

//

interface PerformanceInsightsProps {
  sessions: Session[];
  className?: string;
}

export function PerformanceInsights({ sessions, className }: PerformanceInsightsProps) {
  const total = sessions.length;
  const completed = sessions.filter((s) => !!s.endedAt).length;
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

  const streak = computeStreak(sessions);
  const subjectCount = uniqueSubjectList(sessions).length;

  // Build a 5-point mini-chart from sessions over the last 5 days
  const today = new Date();
  const miniChart = Array.from({ length: 5 }, (_, i) => {
    const day = new Date(today);
    day.setDate(today.getDate() - (4 - i));
    const daySessions = sessions.filter((s) => {
      const d = new Date(s.createdAt);
      return (
        d.getFullYear() === day.getFullYear() &&
        d.getMonth() === day.getMonth() &&
        d.getDate() === day.getDate()
      );
    }).length;
    return Math.min(daySessions * 25, 100);
  });

  return (
    <section className={className}>
      <h3 className="font-display mb-6 text-lg font-bold text-foreground">Performance Insights</h3>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <MetricCard
          icon="analytics"
          iconClass="text-primary"
          label="Completion Rate"
          value={`${completionRate}%`}
          bar={completionRate}
        />
        <MetricCard
          icon="local_fire_department"
          iconClass="text-accent-coral"
          label="Focus Trend"
          value={streak}
          sub="day streak"
          miniChart={miniChart}
        />
        <MetricCard
          icon="auto_stories"
          iconClass="text-accent-blue"
          label="Subjects"
          value={subjectCount}
          sub="explored"
          note={
            subjectCount > 0
              ? `Across ${total} total session${total !== 1 ? 's' : ''}`
              : 'Start a session to track subjects.'
          }
        />
      </div>
    </section>
  );
}
