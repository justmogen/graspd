/**
 * MonthlyCalendarGrid
 *
 * Full-page monthly calendar view.
 * Mobile: 2-row nav bar, compact cells with colored dots.
 * Desktop (sm+): full text chips, single-row nav.
 */

import { useState, useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';

import { cn } from '@/lib/cn';
import { usePlannerStore } from '../store/planner-store';
import {
  getMonthCalendarDates,
  getMonthLabel,
  getMonthYear,
  isSameDay,
  getSubjectColor,
  dateToYMD,
} from '../data';
import { SessionBlock } from './session-block';
import { CalendarNav, UnscheduledBacklog } from './calendar-shared';
import { PLAN_TYPE_ICON } from './plan-dialog-config';
import type { ScheduledSession } from '../types';
import type { LessonPlan } from '@/lib/lesson-plan-api';

const MAX_CHIPS = 3;
const DOW_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

interface MonthlyCalendarGridProps {
  sessionsByDateStr: Map<string, ScheduledSession[]>;
  unscheduledPlans: LessonPlan[];
  onCellClick?: (date: Date) => void;
  onSessionClick?: (session: ScheduledSession) => void;
  onUnscheduledClick?: (plan: LessonPlan) => void;
}

// ─── Month cell ───────────────────────────────────────────────────────────────

function MonthCell({
  date,
  isCurrentMonth,
  isToday,
  sessions,
  onCellClick,
  onSessionClick,
}: {
  date: Date;
  isCurrentMonth: boolean;
  isToday: boolean;
  sessions: ScheduledSession[];
  onCellClick?: (date: Date) => void;
  onSessionClick?: (session: ScheduledSession) => void;
}) {
  const [overflowOpen, setOverflowOpen] = useState(false);
  const visible = sessions.slice(0, MAX_CHIPS);
  const hidden = sessions.slice(MAX_CHIPS);
  const isEmpty = sessions.length === 0;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onCellClick?.(date)}
      onKeyDown={(e) => e.key === 'Enter' && onCellClick?.(date)}
      className={cn(
        'group relative flex flex-col border-b border-r border-border/50',
        'cursor-pointer transition-colors duration-100',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/30',
        isCurrentMonth
          ? isToday
            ? 'bg-primary/[0.02] hover:bg-primary/[0.045]'
            : 'bg-background hover:bg-raised/40'
          : 'bg-surface/20 hover:bg-surface/40',
      )}
    >
      {/* Date number */}
      <div className="flex shrink-0 items-center justify-between px-1.5 pt-1.5 pb-1 sm:px-2 sm:pt-2">
        <span
          className={cn(
            'flex h-[20px] w-[20px] items-center justify-center rounded-full text-[11px] font-bold sm:h-[22px] sm:w-[22px] sm:text-[12px]',
            isToday
              ? 'gradient-primary text-white shadow-(--shadow-glow)'
              : isCurrentMonth
                ? 'text-foreground'
                : 'text-faint/50',
          )}
        >
          {date.getDate()}
        </span>
        {sessions.length > 0 && (
          <span className="hidden rounded-full bg-primary/10 px-1.5 py-0.5 text-[9px] font-bold text-primary sm:inline">
            {sessions.length}
          </span>
        )}
      </div>

      {/* MOBILE: colored event strips (full-width bars per session, max 3) */}
      {sessions.length > 0 && (
        <div className="flex flex-col gap-[2px] px-1 pb-1 sm:hidden">
          {sessions.slice(0, 3).map((session) => {
            const color = getSubjectColor(session.subject);
            return (
              <span
                key={session.id}
                className={cn(
                  'block h-[4px] w-full rounded-[2px]',
                  color.dot.replace('rounded-full', ''),
                )}
                style={{
                  opacity: session.status === 'completed' ? 0.3 : 0.85,
                  background: 'currentColor',
                }}
              />
            );
          })}
          {sessions.length > 3 && (
            <span className="text-[8px] font-bold leading-none text-faint">
              +{sessions.length - 3}
            </span>
          )}
        </div>
      )}

      {/* DESKTOP: text chip list */}
      <div className="hidden flex-1 flex-col gap-[3px] px-1.5 pb-1.5 sm:flex">
        {visible.map((session) => {
          const color = getSubjectColor(session.subject);
          const typeIcon = PLAN_TYPE_ICON[session.planType] ?? 'school';
          return (
            <button
              key={session.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSessionClick?.(session);
              }}
              title={`${session.title} (${session.planType})`}
              className={cn(
                'flex w-full items-center gap-1 rounded-[5px] px-1.5 py-[3px] text-left',
                'transition-all hover:brightness-95 active:scale-[0.97]',
                color.bg,
                'border-l-[2.5px]',
                color.border,
                session.status === 'completed' && 'opacity-45',
              )}
            >
              <span
                className="material-symbols-outlined shrink-0 text-[10px]"
                style={{ fontVariationSettings: "'FILL' 1", color: 'inherit' }}
              >
                {typeIcon}
              </span>
              <span
                className={cn(
                  'min-w-0 flex-1 truncate text-[11px] font-semibold leading-none',
                  color.text,
                  session.status === 'completed' && 'line-through',
                )}
              >
                {session.title}
              </span>
              {session.status === 'completed' && (
                <span
                  className="material-symbols-outlined shrink-0 text-[9px] text-accent-green"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  check_circle
                </span>
              )}
            </button>
          );
        })}

        {hidden.length > 0 && (
          <div className="relative">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setOverflowOpen((v) => !v);
              }}
              className="flex w-full items-center gap-1 rounded-[5px] border border-dashed border-border px-1.5 py-[3px] text-[10px] font-semibold text-muted transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
            >
              <span className="material-symbols-outlined text-[10px]">more_horiz</span>+
              {hidden.length} more
            </button>
            {overflowOpen && (
              <>
                <button
                  type="button"
                  aria-label="Close"
                  className="fixed inset-0 z-30 cursor-default"
                  onClick={(e) => {
                    e.stopPropagation();
                    setOverflowOpen(false);
                  }}
                />
                <div className="glass-card absolute left-0 top-full z-40 mt-1 w-56 p-2.5 shadow-xl">
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-faint">
                    {date.toLocaleDateString('en-US', {
                      weekday: 'long',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </p>
                  <div className="space-y-1">
                    {hidden.map((s) => (
                      <SessionBlock
                        key={s.id}
                        session={s}
                        variant="compact"
                        onClick={(sess) => {
                          onSessionClick?.(sess);
                          setOverflowOpen(false);
                        }}
                      />
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Add overlay on hover (empty cells) */}
      {isEmpty && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-150 group-hover:opacity-100"
        >
          <div className="hidden items-center gap-1.5 rounded-xl border border-dashed border-primary/40 bg-background/80 px-3 py-1.5 backdrop-blur-[2px] sm:flex">
            <span className="material-symbols-outlined text-sm text-primary">add</span>
            <span className="text-[11px] font-semibold text-primary">Add plan</span>
          </div>
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 sm:hidden">
            <span className="material-symbols-outlined text-sm text-primary">add</span>
          </div>
        </div>
      )}
      {!isEmpty && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-1.5 right-1.5 opacity-0 transition-opacity duration-150 group-hover:opacity-100"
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

export function MonthlyCalendarGrid({
  sessionsByDateStr,
  unscheduledPlans,
  onCellClick,
  onSessionClick,
  onUnscheduledClick,
}: MonthlyCalendarGridProps) {
  const { monthOffset, nextMonth, prevMonth, goToThisMonth, viewMode, setViewMode } =
    usePlannerStore(
      useShallow((s) => ({
        monthOffset: s.monthOffset,
        nextMonth: s.nextMonth,
        prevMonth: s.prevMonth,
        goToThisMonth: s.goToThisMonth,
        viewMode: s.viewMode,
        setViewMode: s.setViewMode,
      })),
    );

  const calDates = useMemo(() => getMonthCalendarDates(monthOffset), [monthOffset]);
  const today = useMemo(() => new Date(), []);
  const { month } = useMemo(() => getMonthYear(monthOffset), [monthOffset]);
  const monthLabel = useMemo(() => getMonthLabel(monthOffset), [monthOffset]);
  const isCurrentMonth = monthOffset === 0;

  const totalSessions = useMemo(
    () => Array.from(sessionsByDateStr.values()).reduce((sum, a) => sum + a.length, 0),
    [sessionsByDateStr],
  );

  return (
    <section className="flex min-w-0 flex-1 flex-col overflow-hidden bg-background">
      <CalendarNav
        label={monthLabel}
        totalSessions={totalSessions}
        isCurrent={isCurrentMonth}
        onPrev={prevMonth}
        onNext={nextMonth}
        onToday={goToThisMonth}
        prevAriaLabel="Previous month"
        nextAriaLabel="Next month"
        viewMode={viewMode}
        setViewMode={setViewMode}
      />

      {/* ── Calendar body ── */}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        {/* Sticky day-of-week header */}
        <div className="sticky top-0 z-20 grid shrink-0 grid-cols-7 border-b border-border bg-surface/95 backdrop-blur-sm">
          {DOW_LABELS.map((dow, i) => (
            <div
              key={dow}
              className={cn(
                'py-2 text-center text-[10px] font-bold uppercase tracking-[0.1em] text-faint sm:py-2.5 sm:tracking-[0.13em]',
                i < 6 && 'border-r border-border/40',
              )}
            >
              <span className="sm:hidden">{dow.charAt(0)}</span>
              <span className="hidden sm:inline">{dow}</span>
            </div>
          ))}
        </div>

        {/* 6 × 7 grid */}
        <div
          className="grid flex-1 grid-cols-7"
          style={{ gridTemplateRows: 'repeat(6, minmax(56px, 1fr))' }}
        >
          {calDates.map((date, idx) => {
            const isCurrentMonthDay = date.getMonth() === month;
            const isToday = isSameDay(date, today);
            const dateStr = dateToYMD(date);
            const sessions = isCurrentMonthDay ? (sessionsByDateStr.get(dateStr) ?? []) : [];

            return (
              <MonthCell
                key={idx}
                date={date}
                isCurrentMonth={isCurrentMonthDay}
                isToday={isToday}
                sessions={sessions}
                onCellClick={onCellClick}
                onSessionClick={onSessionClick}
              />
            );
          })}
        </div>

        <UnscheduledBacklog plans={unscheduledPlans} onPlanClick={onUnscheduledClick} />
      </div>
    </section>
  );
}
