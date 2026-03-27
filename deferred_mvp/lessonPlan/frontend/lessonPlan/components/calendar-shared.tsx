/**
 * Shared UI pieces used by both WeeklyCalendarGrid and MonthlyCalendarGrid.
 *
 * - CalendarNav: mobile 2-row + desktop single-row navigation bar
 * - UnscheduledBacklog: bottom strip showing unscheduled lesson plans
 */

import { cn } from '@/lib/cn';
import { getSubjectColor } from '../data';
import type { CalendarViewMode } from '../types';
import type { LessonPlan } from '@/lib/lesson-plan-api';

// ─── CalendarNav ─────────────────────────────────────────────────────────────

interface CalendarNavProps {
  /** Main label shown in the center (e.g. "Mar 10 – Mar 16, 2026") */
  label: string;
  /** Shorter label for mobile (e.g. "Mar 10 – Mar 16") */
  shortLabel?: string;
  /** Total lessons count badge */
  totalSessions: number;
  /** Whether the current period is "today" (highlights the Today button) */
  isCurrent: boolean;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  prevAriaLabel: string;
  nextAriaLabel: string;
  viewMode: CalendarViewMode;
  setViewMode: (mode: CalendarViewMode) => void;
}

export function CalendarNav({
  label,
  shortLabel,
  totalSessions,
  isCurrent,
  onPrev,
  onNext,
  onToday,
  prevAriaLabel,
  nextAriaLabel,
  viewMode,
  setViewMode,
}: CalendarNavProps) {
  const todayBtnClass = cn(
    'rounded-lg border text-xs font-semibold',
    isCurrent
      ? 'border-primary/40 bg-primary/8 text-primary'
      : 'border-border bg-surface text-muted',
  );

  return (
    <>
      {/* ── MOBILE nav — 2 rows ── */}
      <div className="flex shrink-0 flex-col gap-1.5 border-b border-border px-4 py-2.5 sm:hidden">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onPrev}
            aria-label={prevAriaLabel}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted active:bg-raised"
          >
            <span className="material-symbols-outlined text-xl">chevron_left</span>
          </button>
          <div className="flex items-center gap-1.5">
            <h3 className="font-display text-sm font-bold text-foreground">
              {shortLabel ?? label}
            </h3>
            {totalSessions > 0 && (
              <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary">
                {totalSessions}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onNext}
            aria-label={nextAriaLabel}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted active:bg-raised"
          >
            <span className="material-symbols-outlined text-xl">chevron_right</span>
          </button>
        </div>
        <div className="flex items-center justify-between">
          <button type="button" onClick={onToday} className={cn(todayBtnClass, 'px-3 py-1')}>
            Today
          </button>
          <ViewModeToggle viewMode={viewMode} setViewMode={setViewMode} variant="icon" />
        </div>
      </div>

      {/* ── DESKTOP nav — single row ── */}
      <div className="hidden shrink-0 items-center justify-between gap-3 border-b border-border px-5 py-3 sm:flex">
        <div className="flex min-w-0 items-center gap-3">
          <h3 className="truncate font-display text-base font-bold text-foreground">{label}</h3>
          {totalSessions > 0 && (
            <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-bold text-primary">
              {totalSessions} lesson{totalSessions !== 1 ? 's' : ''}
            </span>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onPrev}
              aria-label={prevAriaLabel}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-raised hover:text-foreground"
            >
              <span className="material-symbols-outlined text-lg">chevron_left</span>
            </button>
            <button
              type="button"
              onClick={onToday}
              className={cn(
                todayBtnClass,
                'px-3.5 py-1.5 transition-all',
                !isCurrent && 'hover:bg-raised hover:text-foreground',
              )}
            >
              Today
            </button>
            <button
              type="button"
              onClick={onNext}
              aria-label={nextAriaLabel}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-raised hover:text-foreground"
            >
              <span className="material-symbols-outlined text-lg">chevron_right</span>
            </button>
          </div>
          <ViewModeToggle viewMode={viewMode} setViewMode={setViewMode} variant="text" />
        </div>
      </div>
    </>
  );
}

// ─── ViewModeToggle ──────────────────────────────────────────────────────────

function ViewModeToggle({
  viewMode,
  setViewMode,
  variant,
}: {
  viewMode: CalendarViewMode;
  setViewMode: (mode: CalendarViewMode) => void;
  variant: 'icon' | 'text';
}) {
  return (
    <div className="flex gap-[2px] rounded-lg border border-border bg-surface p-[3px]">
      {(['month', 'week'] as const).map((mode) => (
        <button
          key={mode}
          type="button"
          onClick={() => setViewMode(mode)}
          title={mode === 'month' ? 'Month view' : 'Week view'}
          aria-label={mode === 'month' ? 'Month view' : 'Week view'}
          className={cn(
            variant === 'icon'
              ? 'flex h-7 w-8 items-center justify-center rounded-md transition-all'
              : 'rounded-md px-3 py-[5px] text-xs font-semibold transition-all capitalize',
            viewMode === mode
              ? 'bg-primary text-white shadow-sm'
              : variant === 'icon'
                ? 'text-muted'
                : 'text-muted hover:text-foreground',
          )}
        >
          {variant === 'icon' ? (
            <span className="material-symbols-outlined text-[15px]">
              {mode === 'month' ? 'calendar_view_month' : 'calendar_view_week'}
            </span>
          ) : (
            mode
          )}
        </button>
      ))}
    </div>
  );
}

// ─── UnscheduledBacklog ──────────────────────────────────────────────────────

interface UnscheduledBacklogProps {
  plans: LessonPlan[];
  onPlanClick?: (plan: LessonPlan) => void;
}

export function UnscheduledBacklog({ plans, onPlanClick }: UnscheduledBacklogProps) {
  if (plans.length === 0) return null;

  return (
    <div className="shrink-0 border-t border-border bg-raised/40 px-4 py-3 sm:px-5">
      <div className="mb-2 flex items-center gap-2">
        <span className="material-symbols-outlined text-[14px] text-faint">schedule</span>
        <span className="text-[11px] font-bold uppercase tracking-wider text-faint">
          Unscheduled
        </span>
        <span className="rounded-full bg-border px-2 py-0.5 text-[10px] font-bold text-muted">
          {plans.length}
        </span>
        <span className="ml-1 hidden text-[10px] text-faint sm:inline">
          &middot; tap to schedule
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {plans.map((plan) => {
          const color = getSubjectColor(plan.subject);
          return (
            <button
              key={plan.id}
              type="button"
              onClick={() => onPlanClick?.(plan)}
              className={cn(
                'flex items-center gap-1.5 rounded-md border-l-[3px] px-2 py-1.5 sm:px-2.5',
                'transition-all hover:brightness-95 active:scale-[0.97]',
                color.border,
                color.bg,
              )}
            >
              <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', color.dot)} />
              <span className="max-w-[100px] truncate text-[11px] font-semibold text-foreground sm:max-w-[140px]">
                {plan.title}
              </span>
              <span className="text-[10px] text-faint">{plan.durationMinutes}m</span>
              <span className="material-symbols-outlined ml-0.5 text-[12px] text-faint">
                calendar_add_on
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
