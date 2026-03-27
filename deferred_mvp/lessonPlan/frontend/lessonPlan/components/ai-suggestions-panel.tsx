/**
 * AISuggestionsPanel
 *
 * Right sidebar of the Study Planner:
 *   - Grouped plan list: Today → Upcoming → Unscheduled → Completed
 *   - Start Session CTA per plan
 *   - Edit / Delete actions
 *   - New Plan quick-add button
 */

import { useState, useMemo } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { cn } from '@/lib/cn';
import { getSubjectColor, dateToYMD } from '../data';
import {
  useLessonPlans,
  useUpdateLessonPlan,
  useDeleteLessonPlan,
} from '../hooks/use-lesson-plans';
import type { LessonPlan } from '@/lib/lesson-plan-api';
import { PLAN_TYPE_ICON, PLAN_TYPE_COLOR } from './plan-dialog-config';
import { Skeleton } from '@/components/ui/skeleton';

type PlanGroup = 'today' | 'upcoming' | 'past' | 'unscheduled' | 'completed';

function getPlanGroup(plan: LessonPlan, todayStr: string): PlanGroup {
  if (plan.status === 'completed') return 'completed';
  if (!plan.scheduledAt) return 'unscheduled';
  const dateStr = dateToYMD(new Date(plan.scheduledAt));
  if (dateStr === todayStr) return 'today';
  if (dateStr > todayStr) return 'upcoming';
  return 'past';
}

function formatScheduledAt(scheduledAt: string, todayStr: string): string {
  try {
    const d = new Date(scheduledAt);
    const dateStr = dateToYMD(d);
    const timeStr = d.toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' });
    if (dateStr === todayStr) return `Today · ${timeStr}`;
    return d.toLocaleDateString('en-KE', { month: 'short', day: 'numeric' }) + ` · ${timeStr}`;
  } catch {
    return '';
  }
}

// ─── Individual plan row ──────────────────────────────────────────────────────

function PlanRow({
  plan,
  todayStr,
  onEdit,
}: {
  plan: LessonPlan;
  todayStr: string;
  onEdit: (plan: LessonPlan) => void;
}) {
  const navigate = useNavigate();
  const updatePlan = useUpdateLessonPlan();
  const deletePlan = useDeleteLessonPlan();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const color = getSubjectColor(plan.subject);
  const typeIcon = PLAN_TYPE_ICON[plan.planType ?? 'tutoring'] ?? 'school';
  const typeColor = PLAN_TYPE_COLOR[plan.planType ?? 'tutoring'] ?? 'text-muted';
  const group = getPlanGroup(plan, todayStr);
  const isDeleting = deletePlan.isPending && deletePlan.variables === plan.id;
  const isUpdating = updatePlan.isPending && updatePlan.variables?.id === plan.id;
  const isPending = isDeleting || isUpdating;

  const canStart = plan.planType === 'tutoring' || plan.planType === 'general';
  const scheduledLabel = plan.scheduledAt ? formatScheduledAt(plan.scheduledAt, todayStr) : null;

  function handleStart() {
    void navigate({ to: '/tutoring', search: { subject: plan.subject } });
  }

  function handleToggleDone() {
    updatePlan.mutate({
      id: plan.id,
      payload: { status: plan.status === 'completed' ? 'active' : 'completed' },
    });
  }

  return (
    <div
      className={cn(
        'group rounded-xl border border-border/60 bg-surface transition-all',
        'hover:border-primary/20 hover:shadow-(--shadow-soft)',
        isDeleting && 'opacity-40',
        group === 'today' && 'border-primary/20 bg-primary/[0.02]',
      )}
    >
      {/* Main row */}
      <div className="flex items-center gap-2.5 px-3 py-2.5">
        {/* Type icon */}
        <div
          className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-lg', color.bg)}
        >
          <span
            className={cn('material-symbols-outlined text-[14px]', typeColor)}
            style={{ fontVariationSettings: "'FILL' 1" }}
          >
            {typeIcon}
          </span>
        </div>

        {/* Info */}
        <div className="min-w-0 flex-1">
          <p
            className={cn(
              'truncate text-xs font-bold text-foreground',
              plan.status === 'completed' && 'line-through opacity-60',
            )}
          >
            {plan.title}
          </p>
          <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-faint">
            <span className={cn('font-semibold', color.text)}>{color.label}</span>
            <span>·</span>
            <span>Gr {plan.grade}</span>
            <span>·</span>
            <span>{plan.durationMinutes}m</span>
          </div>
          {scheduledLabel && (
            <p
              className={cn(
                'mt-0.5 flex items-center gap-1 text-[10px]',
                group === 'today' ? 'font-semibold text-primary' : 'text-muted',
                group === 'past' && 'text-warning',
              )}
            >
              <span className="material-symbols-outlined text-[10px]">
                {group === 'past' ? 'history' : 'schedule'}
              </span>
              {scheduledLabel}
              {group === 'past' && (
                <span className="ml-0.5 rounded-full bg-warning/10 px-1.5 text-[9px] font-bold text-warning">
                  missed
                </span>
              )}
            </p>
          )}
        </div>

        {/* Actions (visible on hover, or when confirm delete active) */}
        <div
          className={cn(
            'flex shrink-0 items-center gap-1 transition-opacity',
            confirmDelete ? 'opacity-100' : 'opacity-0 group-hover:opacity-100',
          )}
        >
          {confirmDelete ? (
            <>
              <button
                type="button"
                disabled={isPending}
                onClick={() => {
                  deletePlan.mutate(plan.id);
                  setConfirmDelete(false);
                }}
                className="flex h-6 w-6 items-center justify-center rounded-lg bg-error/10 text-error hover:bg-error/20 disabled:opacity-50"
                title="Confirm delete"
                aria-label="Confirm delete"
              >
                {isDeleting ? (
                  <span className="material-symbols-outlined animate-spin text-[11px]">
                    progress_activity
                  </span>
                ) : (
                  <span className="material-symbols-outlined text-[11px]">check</span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="flex h-6 w-6 items-center justify-center rounded-lg bg-raised text-muted hover:text-foreground"
                title="Cancel"
                aria-label="Cancel delete"
              >
                <span className="material-symbols-outlined text-[11px]">close</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={isPending}
                onClick={handleToggleDone}
                className={cn(
                  'flex h-6 w-6 items-center justify-center rounded-lg transition-all disabled:opacity-50',
                  plan.status === 'completed'
                    ? 'text-accent-green hover:bg-accent-green/10'
                    : 'text-faint hover:bg-raised hover:text-accent-green',
                )}
                title={plan.status === 'completed' ? 'Mark active' : 'Mark done'}
                aria-label={plan.status === 'completed' ? 'Mark active' : 'Mark done'}
              >
                <span
                  className="material-symbols-outlined text-[13px]"
                  style={{ fontVariationSettings: `'FILL' ${plan.status === 'completed' ? 1 : 0}` }}
                >
                  check_circle
                </span>
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={() => onEdit(plan)}
                className="flex h-6 w-6 items-center justify-center rounded-lg text-faint transition-all hover:bg-primary/8 hover:text-primary disabled:opacity-50"
                title="Edit plan"
                aria-label="Edit plan"
              >
                <span className="material-symbols-outlined text-[13px]">edit</span>
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={() => setConfirmDelete(true)}
                className="flex h-6 w-6 items-center justify-center rounded-lg text-faint transition-all hover:bg-error/8 hover:text-error disabled:opacity-50"
                title="Delete plan"
                aria-label="Delete plan"
              >
                <span className="material-symbols-outlined text-[13px]">delete</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Start Session bar (today/upcoming/past/unscheduled + active) */}
      {plan.status !== 'completed' && (
        <div className="border-t border-border/40 px-3 py-2">
          {canStart ? (
            <button
              type="button"
              onClick={handleStart}
              className="group/start flex w-full items-center gap-2 rounded-lg bg-primary/6 px-2.5 py-1.5 text-left text-xs font-semibold text-primary transition-all hover:bg-primary/12 active:scale-[0.98]"
            >
              <span
                className="material-symbols-outlined text-[13px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                play_circle
              </span>
              Start session
              <span className="material-symbols-outlined ml-auto text-[12px] transition-transform group-hover/start:translate-x-0.5">
                arrow_forward
              </span>
            </button>
          ) : (
            <div className="flex items-center gap-2 px-1 py-1 text-[11px] text-faint">
              <span className="material-symbols-outlined text-[12px]">hourglass_empty</span>
              {plan.planType === 'quickfire' ? 'Quickfire' : 'Exam Prep'} mode coming soon
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Group section ────────────────────────────────────────────────────────────

function GroupSection({
  title,
  icon,
  plans,
  todayStr,
  badge,
  onEdit,
  defaultCollapsed = false,
}: {
  title: string;
  icon: string;
  plans: LessonPlan[];
  todayStr: string;
  badge?: string;
  onEdit: (plan: LessonPlan) => void;
  defaultCollapsed?: boolean;
}) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);

  if (plans.length === 0) return null;

  return (
    <div>
      <button
        type="button"
        onClick={() => setCollapsed((v) => !v)}
        className="mb-2 flex w-full items-center gap-1.5 text-left"
      >
        <span className="material-symbols-outlined text-[13px] text-faint">{icon}</span>
        <span className="text-[10px] font-bold uppercase tracking-wider text-faint">{title}</span>
        {badge && (
          <span className="ml-0.5 rounded-full bg-primary/10 px-1.5 py-0.5 text-[9px] font-bold text-primary">
            {badge}
          </span>
        )}
        <span
          className="material-symbols-outlined ml-auto text-[12px] text-faint transition-transform"
          style={{ transform: collapsed ? 'rotate(-90deg)' : 'rotate(0deg)' }}
        >
          expand_more
        </span>
      </button>
      {!collapsed && (
        <div className="space-y-1.5">
          {plans.map((plan) => (
            <PlanRow key={plan.id} plan={plan} todayStr={todayStr} onEdit={onEdit} />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Main export ──────────────────────────────────────────────────────────────

export function AISuggestionsPanel({
  onNewPlan,
  onEditPlan,
  className,
}: {
  onNewPlan: () => void;
  onEditPlan: (plan: LessonPlan) => void;
  /** Override outer `aside` classes. Defaults to the xl desktop sidebar style. */
  className?: string;
}) {
  const { data: allPlans = [], isLoading } = useLessonPlans({ limit: 200 });

  const todayStr = useMemo(() => dateToYMD(new Date()), []);

  const { todayPlans, upcomingPlans, pastPlans, unscheduledPlans, completedPlans } = useMemo(() => {
    const today: LessonPlan[] = [];
    const upcoming: LessonPlan[] = [];
    const past: LessonPlan[] = [];
    const unscheduled: LessonPlan[] = [];
    const completed: LessonPlan[] = [];

    for (const plan of allPlans) {
      const g = getPlanGroup(plan, todayStr);
      if (g === 'today') today.push(plan);
      else if (g === 'upcoming') upcoming.push(plan);
      else if (g === 'past') past.push(plan);
      else if (g === 'unscheduled') unscheduled.push(plan);
      else completed.push(plan);
    }

    // Sort today + upcoming by scheduledAt ascending
    const byDate = (a: LessonPlan, b: LessonPlan) =>
      new Date(a.scheduledAt!).getTime() - new Date(b.scheduledAt!).getTime();
    today.sort(byDate);
    upcoming.sort(byDate);

    return {
      todayPlans: today,
      upcomingPlans: upcoming,
      pastPlans: past,
      unscheduledPlans: unscheduled,
      completedPlans: completed,
    };
  }, [allPlans, todayStr]);

  const totalActive =
    todayPlans.length + upcomingPlans.length + pastPlans.length + unscheduledPlans.length;

  if (isLoading) {
    return (
      <aside
        className={cn(
          'hidden w-72 shrink-0 flex-col overflow-hidden border-l border-border bg-surface/40 xl:flex',
          className,
        )}
      >
        <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-5">
          <Skeleton className="mb-1 h-4 w-24 rounded" />
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
      </aside>
    );
  }

  return (
    <aside
      className={cn(
        'hidden w-72 shrink-0 flex-col overflow-hidden border-l border-border bg-surface/40 xl:flex',
        className,
      )}
    >
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-border px-5 py-4">
        <div className="flex items-center gap-2">
          <span
            className="material-symbols-outlined text-primary"
            style={{ fontVariationSettings: "'FILL' 1" }}
          >
            event_list
          </span>
          <h3 className="text-sm font-bold text-foreground">My Plans</h3>
          {totalActive > 0 && (
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
              {totalActive}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onNewPlan}
          className="flex h-7 w-7 items-center justify-center rounded-lg text-faint transition-colors hover:bg-raised hover:text-primary"
          title="New plan"
          aria-label="New plan"
        >
          <span className="material-symbols-outlined text-base">add</span>
        </button>
      </div>

      {/* Scrollable content */}
      <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-5">
        {allPlans.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
            <span className="material-symbols-outlined text-4xl text-faint">event_note</span>
            <div>
              <p className="text-xs font-semibold text-foreground">No plans yet</p>
              <p className="mt-0.5 text-[11px] text-muted">
                Create your first plan to start scheduling study sessions.
              </p>
            </div>
            <button
              type="button"
              onClick={onNewPlan}
              className="mt-2 flex items-center gap-1.5 rounded-xl bg-primary/10 px-4 py-2 text-xs font-semibold text-primary transition-all hover:bg-primary/20"
            >
              <span className="material-symbols-outlined text-sm">add</span>
              New Plan
            </button>
          </div>
        ) : (
          <>
            <GroupSection
              title="Today"
              icon="today"
              plans={todayPlans}
              todayStr={todayStr}
              badge={todayPlans.length > 0 ? String(todayPlans.length) : undefined}
              onEdit={onEditPlan}
            />
            <GroupSection
              title="Upcoming"
              icon="upcoming"
              plans={upcomingPlans}
              todayStr={todayStr}
              onEdit={onEditPlan}
            />
            <GroupSection
              title="Unscheduled"
              icon="schedule"
              plans={unscheduledPlans}
              todayStr={todayStr}
              onEdit={onEditPlan}
            />
            <GroupSection
              title="Missed"
              icon="history"
              plans={pastPlans}
              todayStr={todayStr}
              onEdit={onEditPlan}
            />
            <GroupSection
              title="Completed"
              icon="check_circle"
              plans={completedPlans}
              todayStr={todayStr}
              onEdit={onEditPlan}
              defaultCollapsed={completedPlans.length > 3}
            />
          </>
        )}
      </div>

      {/* Footer */}
      <div className="shrink-0 border-t border-border bg-surface p-5">
        <button
          type="button"
          onClick={onNewPlan}
          className="group flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border py-2.5 text-faint transition-all hover:border-primary/50 hover:bg-primary/5 hover:text-primary"
        >
          <span className="material-symbols-outlined text-lg transition-transform group-hover:scale-110">
            add_circle
          </span>
          <span className="text-sm font-bold">New Plan</span>
        </button>
      </div>
    </aside>
  );
}
