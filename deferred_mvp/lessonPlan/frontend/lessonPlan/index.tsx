import { useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { Link } from '@tanstack/react-router';

import { NavBar } from '@/components/shared/nav-bar';
import { ProfileDropdownButton } from '@/features/dashboard/components/profile-dropdown-button';
import { useLessonPlans } from './hooks/use-lesson-plans';
import { usePlannerStore } from './store/planner-store';
import { MonthlyCalendarGrid } from './components/monthly-calendar-grid';
import { WeeklyCalendarGrid } from './components/weekly-calendar-grid';
import { AISuggestionsPanel } from './components/ai-suggestions-panel';
import { PlanDialog } from './components/plan-dialog';
import { dateToYMD } from './data';
import { cn } from '@/lib/cn';
import type { ScheduledSession } from './types';
import type { LessonPlan } from '@/lib/lesson-plan-api';

const EMPTY_PLANS: LessonPlan[] = [];

export default function StudyPlannerPage() {
  const viewMode = usePlannerStore((s) => s.viewMode);
  const { data: lessonPlans } = useLessonPlans({ limit: 200 });
  const plans = lessonPlans ?? EMPTY_PLANS;

  // ── Build sessionsByDateStr + unscheduled list ─────────────────────────────
  const { sessionsByDateStr, unscheduledPlans } = useMemo(() => {
    const map = new Map<string, ScheduledSession[]>();
    const unscheduled: LessonPlan[] = [];

    for (const plan of plans) {
      if (!plan.scheduledAt) {
        unscheduled.push(plan);
        continue;
      }
      const planDate = new Date(plan.scheduledAt);
      const dateStr = dateToYMD(planDate);
      const session: ScheduledSession = {
        id: plan.id,
        lessonPlanId: plan.id,
        subject: plan.subject,
        title: plan.title,
        dayIndex: 0,
        scheduledAt: plan.scheduledAt,
        durationMinutes: plan.durationMinutes,
        status: plan.status,
        planType: plan.planType ?? 'tutoring',
      };
      const existing = map.get(dateStr) ?? [];
      map.set(dateStr, [...existing, session]);
    }

    return { sessionsByDateStr: map, unscheduledPlans: unscheduled };
  }, [plans]);

  // ── Dialog state ───────────────────────────────────────────────────────────
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogKey, setDialogKey] = useState(0);
  const [editPlan, setEditPlan] = useState<LessonPlan | undefined>();
  const [initialDate, setInitialDate] = useState<Date | undefined>();

  function openCreate(date?: Date) {
    setEditPlan(undefined);
    setInitialDate(date);
    setDialogKey((k) => k + 1);
    setDialogOpen(true);
  }

  function openEdit(plan: LessonPlan) {
    setEditPlan(plan);
    setInitialDate(undefined);
    setDialogKey((k) => k + 1);
    setDialogOpen(true);
  }

  function closeDialog() {
    setDialogOpen(false);
    setTimeout(() => {
      setEditPlan(undefined);
      setInitialDate(undefined);
    }, 200);
  }

  function handleSessionClick(session: ScheduledSession) {
    const plan = plans.find((p) => p.id === session.lessonPlanId);
    if (plan) openEdit(plan);
  }

  // ── Mobile plans drawer ────────────────────────────────────────────────────
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);

  // Count of active (non-completed) plans for badge
  const activePlanCount = plans.filter((p) => p.status !== 'completed').length;

  const sharedGridProps = {
    sessionsByDateStr,
    unscheduledPlans,
    onCellClick: (date: Date) => openCreate(date),
    onSessionClick: handleSessionClick,
    onUnscheduledClick: (plan: LessonPlan) => openEdit(plan),
  };

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-background">
      <NavBar title="Lesson Planner" />

      <main className="flex flex-1 flex-col overflow-hidden">
        {/* ── Mobile top bar ── */}
        <div className="flex items-center justify-between border-b border-border bg-surface/80 px-4 py-3 backdrop-blur-sm md:hidden">
          <Link to="/dashboard" aria-label="Home">
            <div className="gradient-primary flex h-8 w-8 items-center justify-center rounded-xl shadow-(--shadow-glow)">
              <Sparkles size={15} className="text-white" />
            </div>
          </Link>
          <h2 className="font-display text-sm font-bold text-foreground">Study Planner</h2>
          <div className="flex items-center gap-2">
            {/* Plans drawer toggle */}
            <button
              type="button"
              onClick={() => setMobilePanelOpen(true)}
              className="relative flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-raised hover:text-foreground"
              aria-label="My plans"
            >
              <span
                className="material-symbols-outlined text-lg"
                style={{ fontVariationSettings: "'FILL' 0" }}
              >
                event_list
              </span>
              {activePlanCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[8px] font-bold text-white">
                  {activePlanCount > 9 ? '9+' : activePlanCount}
                </span>
              )}
            </button>
            <ProfileDropdownButton size="sm" />
          </div>
        </div>

        {/* ── Desktop top bar ── */}
        <header className="glass-panel-heavy hidden items-center justify-between border-b border-border px-6 py-3 md:flex">
          <div className="flex items-center gap-3">
            <span
              className="material-symbols-outlined text-primary"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              event_note
            </span>
            <h2 className="font-display text-lg font-bold text-foreground">Study Planner</h2>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => openCreate()}
              className="flex h-9 items-center gap-2 rounded-xl bg-primary/10 px-4 text-sm font-semibold text-primary transition-all hover:bg-primary/20 active:scale-[0.97]"
            >
              <span className="material-symbols-outlined text-base">add</span>
              New Plan
            </button>
            <ProfileDropdownButton />
          </div>
        </header>

        {/* ── Content area ── */}
        <div className="flex flex-1 overflow-hidden">
          {viewMode === 'month' ? (
            <MonthlyCalendarGrid {...sharedGridProps} />
          ) : (
            <WeeklyCalendarGrid {...sharedGridProps} />
          )}
          {/* Desktop sidebar — hidden on mobile */}
          <AISuggestionsPanel onNewPlan={() => openCreate()} onEditPlan={openEdit} />
        </div>

        {/* ── Mobile FAB ── */}
        <button
          type="button"
          onClick={() => openCreate()}
          aria-label="New plan"
          className={cn(
            'fixed bottom-6 right-6 z-30 flex h-14 w-14 items-center justify-center rounded-full shadow-lg',
            'gradient-primary text-white shadow-(--shadow-glow) transition-all active:scale-95 md:hidden',
          )}
        >
          <span className="material-symbols-outlined text-2xl">add</span>
        </button>

        {/* ── Mobile plans drawer (bottom sheet) ── */}
        {mobilePanelOpen && (
          <>
            {/* Backdrop */}
            <button
              type="button"
              aria-label="Close plans"
              className="fixed inset-0 z-40 bg-background/70 backdrop-blur-sm md:hidden"
              onClick={() => setMobilePanelOpen(false)}
            />
            {/* Sheet */}
            <div className="fixed inset-x-0 bottom-0 z-50 flex max-h-[80vh] flex-col rounded-t-2xl border-t border-border bg-surface shadow-xl md:hidden">
              {/* Handle */}
              <div className="flex shrink-0 flex-col items-center pb-1 pt-3">
                <div className="h-1 w-10 rounded-full bg-border" />
              </div>
              {/* Scrollable panel content */}
              <div className="flex-1 overflow-y-auto">
                <AISuggestionsPanel
                  className="flex w-full"
                  onNewPlan={() => {
                    setMobilePanelOpen(false);
                    openCreate();
                  }}
                  onEditPlan={(plan) => {
                    setMobilePanelOpen(false);
                    openEdit(plan);
                  }}
                />
              </div>
            </div>
          </>
        )}

        <PlanDialog
          key={dialogKey}
          open={dialogOpen}
          onClose={closeDialog}
          plan={editPlan}
          initialDate={initialDate}
        />
      </main>
    </div>
  );
}
