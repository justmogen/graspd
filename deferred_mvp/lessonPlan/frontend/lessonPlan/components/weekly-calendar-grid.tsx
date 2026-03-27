/**
 * WeeklyCalendarGrid
 *
 * Week-view calendar. Horizontally scrollable on mobile.
 * Desktop: fills all available space.
 */

import { useState, useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';

import { cn } from '@/lib/cn';
import { usePlannerStore } from '../store/planner-store';
import { getWeekDates, isSameDay, formatDayHeader, dateToYMD } from '../data';
import { SessionBlock } from './session-block';
import { CalendarNav, UnscheduledBacklog } from './calendar-shared';
import type { ScheduledSession } from '../types';
import type { LessonPlan } from '@/lib/lesson-plan-api';

const MAX_VISIBLE = 5;

interface WeeklyCalendarGridProps {
  sessionsByDateStr: Map<string, ScheduledSession[]>;
  unscheduledPlans: LessonPlan[];
  onCellClick?: (date: Date) => void;
  onSessionClick?: (session: ScheduledSession) => void;
  onUnscheduledClick?: (plan: LessonPlan) => void;
}

// ─── Overflow popover ─────────────────────────────────────────────────────────

function OverflowPopover({
  sessions,
  date,
  onClose,
  onSessionClick,
}: {
  sessions: ScheduledSession[];
  date: Date;
  onClose: () => void;
  onSessionClick?: (session: ScheduledSession) => void;
}) {
  const label = date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
  return (
    <>
      <button
        type="button"
        aria-label="Close"
        className="fixed inset-0 z-30 cursor-default"
        onClick={onClose}
      />
      <div className="glass-card absolute left-1/2 top-full z-40 mt-2 w-56 -translate-x-1/2 p-3 shadow-xl">
        <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-faint">{label}</p>
        <div className="space-y-1.5">
          {sessions.map((s) => (
            <SessionBlock
              key={s.id}
              session={s}
              variant="compact"
              onClick={(sess) => {
                onSessionClick?.(sess);
                onClose();
              }}
            />
          ))}
        </div>
      </div>
    </>
  );
}

// ─── Day column ───────────────────────────────────────────────────────────────

function DayColumn({
  date,
  isToday,
  sessions,
  onCellClick,
  onSessionClick,
}: {
  date: Date;
  isToday: boolean;
  sessions: ScheduledSession[];
  onCellClick?: (date: Date) => void;
  onSessionClick?: (session: ScheduledSession) => void;
}) {
  const [overflowOpen, setOverflowOpen] = useState(false);
  const visible = sessions.slice(0, MAX_VISIBLE);
  const hidden = sessions.slice(MAX_VISIBLE);
  const isEmpty = sessions.length === 0;

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`Add plan for ${date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}`}
      onClick={() => onCellClick?.(date)}
      onKeyDown={(e) => e.key === 'Enter' && onCellClick?.(date)}
      className={cn(
        'group relative flex flex-1 cursor-pointer flex-col gap-1.5 p-1.5 sm:p-2',
        'transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/30',
        isToday ? 'hover:bg-primary/[0.04]' : 'hover:bg-raised/40',
      )}
    >
      {visible.map((session) => (
        <div
          key={session.id}
          role="presentation"
          onClick={(e) => {
            e.stopPropagation();
            onSessionClick?.(session);
          }}
        >
          <SessionBlock session={session} />
        </div>
      ))}

      {hidden.length > 0 && (
        <div role="presentation" onClick={(e) => e.stopPropagation()} className="relative">
          <button
            type="button"
            onClick={() => setOverflowOpen((v) => !v)}
            className="flex w-full items-center gap-1 rounded-md border border-dashed border-border px-1.5 py-1 text-[11px] font-semibold text-muted transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary sm:px-2.5 sm:py-1.5"
          >
            <span className="material-symbols-outlined text-[12px]">more_horiz</span>+
            {hidden.length}
          </button>
          {overflowOpen && (
            <OverflowPopover
              sessions={hidden}
              date={date}
              onClose={() => setOverflowOpen(false)}
              onSessionClick={onSessionClick}
            />
          )}
        </div>
      )}

      {/* Centered add overlay for empty columns */}
      {isEmpty && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-150 group-hover:opacity-100"
        >
          <div className="hidden items-center gap-1.5 rounded-xl border border-dashed border-primary/40 bg-background/90 px-3 py-1.5 backdrop-blur-[2px] sm:flex">
            <span className="material-symbols-outlined text-sm text-primary">add</span>
            <span className="text-[11px] font-semibold text-primary">Add</span>
          </div>
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 sm:hidden">
            <span className="material-symbols-outlined text-sm text-primary">add</span>
          </div>
        </div>
      )}

      {!isEmpty && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2 right-1.5 opacity-0 transition-opacity duration-150 group-hover:opacity-100"
        >
          <div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-primary">
            <span className="material-symbols-outlined text-[12px]">add</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main export ──────────────────────────────────────────────────────────────

export function WeeklyCalendarGrid({
  sessionsByDateStr,
  unscheduledPlans,
  onCellClick,
  onSessionClick,
  onUnscheduledClick,
}: WeeklyCalendarGridProps) {
  const { weekOffset, nextWeek, prevWeek, goToToday, viewMode, setViewMode } = usePlannerStore(
    useShallow((s) => ({
      weekOffset: s.weekOffset,
      nextWeek: s.nextWeek,
      prevWeek: s.prevWeek,
      goToToday: s.goToToday,
      viewMode: s.viewMode,
      setViewMode: s.setViewMode,
    })),
  );

  const weekDates = useMemo(() => getWeekDates(weekOffset), [weekOffset]);
  const today = useMemo(() => new Date(), []);

  const weekLabel = useMemo(() => {
    const start = weekDates[0];
    const end = weekDates[6];
    const fmt = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return {
      full: `${fmt(start)} – ${fmt(end)}, ${end.getFullYear()}`,
      short: `${fmt(start)} – ${fmt(end)}`,
    };
  }, [weekDates]);

  const totalSessions = useMemo(() => {
    let count = 0;
    for (const date of weekDates) count += sessionsByDateStr.get(dateToYMD(date))?.length ?? 0;
    return count;
  }, [weekDates, sessionsByDateStr]);

  const isCurrentWeek = weekOffset === 0;

  return (
    <section className="flex min-w-0 flex-1 flex-col overflow-hidden bg-background">
      <CalendarNav
        label={weekLabel.full}
        shortLabel={weekLabel.short}
        totalSessions={totalSessions}
        isCurrent={isCurrentWeek}
        onPrev={prevWeek}
        onNext={nextWeek}
        onToday={goToToday}
        prevAriaLabel="Previous week"
        nextAriaLabel="Next week"
        viewMode={viewMode}
        setViewMode={setViewMode}
      />

      {/* ── Calendar body ── */}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <div className="flex min-h-0 flex-1 flex-col overflow-x-auto">
          <div className="flex min-h-0 min-w-[350px] flex-1 flex-col sm:min-w-0">
            {/* Sticky day-header row */}
            <div className="sticky top-0 z-20 grid grid-cols-7 border-b border-border bg-surface/95 backdrop-blur-sm">
              {weekDates.map((date, idx) => {
                const isToday = isSameDay(date, today);
                const { dow, day } = formatDayHeader(date);
                const count = sessionsByDateStr.get(dateToYMD(date))?.length ?? 0;
                return (
                  <div
                    key={idx}
                    className={cn(
                      'flex flex-col items-center gap-0.5 py-2.5 sm:py-3',
                      idx < 6 && 'border-r border-border/50',
                      isToday && 'bg-primary/[0.02]',
                    )}
                  >
                    <span
                      className={cn(
                        'text-[9px] font-bold uppercase tracking-widest sm:text-[10px]',
                        isToday ? 'text-primary' : 'text-faint',
                      )}
                    >
                      <span className="sm:hidden">{dow.charAt(0)}</span>
                      <span className="hidden sm:inline">{dow}</span>
                    </span>
                    <span
                      className={cn(
                        'flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold sm:h-7 sm:w-7 sm:text-sm',
                        isToday
                          ? 'gradient-primary text-white shadow-(--shadow-glow)'
                          : 'text-foreground',
                      )}
                    >
                      {day}
                    </span>
                    {count > 0 && (
                      <span
                        className={cn(
                          'h-1 w-1 rounded-full',
                          isToday ? 'bg-primary' : 'bg-muted/50',
                        )}
                      />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Day columns grid */}
            <div className="grid min-h-[220px] flex-1 grid-cols-7">
              {weekDates.map((date, idx) => {
                const isToday = isSameDay(date, today);
                const sessions = sessionsByDateStr.get(dateToYMD(date)) ?? [];
                return (
                  <div
                    key={idx}
                    className={cn(
                      'flex min-h-[200px] flex-col',
                      idx < 6 && 'border-r border-border/50',
                      isToday && 'bg-primary/[0.015]',
                    )}
                  >
                    <DayColumn
                      date={date}
                      isToday={isToday}
                      sessions={sessions}
                      onCellClick={onCellClick}
                      onSessionClick={onSessionClick}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <UnscheduledBacklog plans={unscheduledPlans} onPlanClick={onUnscheduledClick} />
      </div>
    </section>
  );
}
