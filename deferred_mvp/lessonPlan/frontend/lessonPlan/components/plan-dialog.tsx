/**
 * PlanDialog — create / edit a lesson plan.
 *
 * Create mode: no `plan` prop  → POST /api/lesson-plans
 * Edit   mode: `plan` provided → PATCH /api/lesson-plans/:id
 *
 * The parent passes a changing `key` prop on each open so this component
 * remounts fresh every time — no stale form state between opens.
 */

import { useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { cn } from '@/lib/cn';
import {
  useCreateLessonPlan,
  useUpdateLessonPlan,
  useDeleteLessonPlan,
} from '../hooks/use-lesson-plans';
import { getSubjectColor, dateToYMD } from '../data';
import type { LessonPlan } from '@/lib/lesson-plan-api';
import {
  DIALOG_SUBJECTS,
  DURATION_OPTIONS,
  PLAN_TYPES,
  PLAN_TYPE_BADGE,
  PLAN_TYPE_ICON,
  DEFAULT_FORM,
  planToForm,
  buildScheduledAt,
  computeEndTime,
  isPastDate,
  type FormState,
} from './plan-dialog-config';

// ─── Component ────────────────────────────────────────────────────────────────

export interface PlanDialogProps {
  open: boolean;
  onClose: () => void;
  plan?: LessonPlan;
  initialDate?: Date;
  initialTitle?: string;
}

export function PlanDialog({ open, onClose, plan, initialDate, initialTitle }: PlanDialogProps) {
  const isEdit = !!plan;
  const navigate = useNavigate();
  const createMutation = useCreateLessonPlan();
  const updateMutation = useUpdateLessonPlan();
  const deleteMutation = useDeleteLessonPlan();
  const isPending =
    createMutation.isPending || updateMutation.isPending || deleteMutation.isPending;
  const error = createMutation.error ?? updateMutation.error ?? deleteMutation.error;

  const [form, setForm] = useState<FormState>(() => {
    if (plan) return planToForm(plan);
    return {
      ...DEFAULT_FORM,
      title: initialTitle ?? '',
      scheduledDate: initialDate ? dateToYMD(initialDate) : '',
    };
  });

  const [subjectOpen, setSubjectOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const payload = {
      title: form.title.trim(),
      subject: form.subject,
      grade: Number(form.grade),
      durationMinutes: Number(form.durationMinutes),
      planType: form.planType,
      scheduledAt: buildScheduledAt(form.scheduledDate, form.scheduledTime),
    };
    if (isEdit) {
      await updateMutation.mutateAsync({ id: plan.id, payload });
    } else {
      await createMutation.mutateAsync(payload);
    }
    handleClose();
  }

  async function handleToggleDone() {
    if (!isEdit) return;
    await updateMutation.mutateAsync({
      id: plan.id,
      payload: { status: plan.status === 'completed' ? 'active' : 'completed' },
    });
    handleClose();
  }

  async function handleDelete() {
    if (!isEdit) return;
    await deleteMutation.mutateAsync(plan.id);
    handleClose();
  }

  function handleStartSession() {
    if (!isEdit) return;
    void navigate({ to: '/tutoring', search: { subject: plan.subject } });
    onClose();
  }

  function handleClose() {
    if (isPending) return;
    setConfirmDelete(false);
    onClose();
  }

  if (!open) return null;

  const selectedColor = getSubjectColor(form.subject);
  const selectedSubjectLabel =
    DIALOG_SUBJECTS.find((s) => s.value === form.subject)?.label ?? 'Subject';
  const pt = PLAN_TYPES.find((p) => p.value === form.planType) ?? PLAN_TYPES[0];
  const endTime = computeEndTime(form.scheduledTime, form.durationMinutes);
  const isDatePast = isPastDate(form.scheduledDate);
  const canStartSession = isEdit && (plan.planType === 'tutoring' || plan.planType === 'general');
  const isComingSoon = isEdit && (plan.planType === 'quickfire' || plan.planType === 'exam');

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center px-4 pb-[env(safe-area-inset-bottom,16px)] pt-4 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="plan-dialog-title"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 cursor-default bg-background/80 backdrop-blur-sm"
        onClick={handleClose}
      />

      {/* Panel */}
      <div className="glass-card relative z-10 w-full max-w-[440px] overflow-hidden rounded-t-2xl shadow-2xl sm:rounded-2xl">
        {/* Header */}
        <div
          className={cn(
            'flex items-center gap-3 border-b border-border/60 px-6 py-4',
            selectedColor.bg,
          )}
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-background/60">
            <span
              className={cn('material-symbols-outlined text-xl', selectedColor.text)}
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              {isEdit ? 'edit_note' : 'event_note'}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <h3 id="plan-dialog-title" className="text-sm font-bold text-foreground">
              {isEdit ? 'Edit Plan' : 'New Lesson Plan'}
            </h3>
            {/* In edit mode show type badge inline */}
            {isEdit ? (
              <div className="mt-0.5 flex items-center gap-1.5">
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold',
                    PLAN_TYPE_BADGE[plan.planType ?? 'tutoring'],
                  )}
                >
                  <span
                    className="material-symbols-outlined text-[10px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    {PLAN_TYPE_ICON[plan.planType ?? 'tutoring']}
                  </span>
                  {pt.label}
                </span>
                <span className="truncate text-xs text-muted">{plan.title}</span>
              </div>
            ) : (
              <p className="text-xs text-muted">Schedule a study session</p>
            )}
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={isPending}
            aria-label="Close dialog"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-faint transition-colors hover:bg-background/60 hover:text-foreground disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-base">close</span>
          </button>
        </div>

        <div className="max-h-[80vh] overflow-y-auto">
          {/* ── Start Session CTA (edit mode only) ── */}
          {isEdit && (
            <div className="px-6 pt-5 pb-1">
              {canStartSession ? (
                <button
                  type="button"
                  onClick={handleStartSession}
                  className="group flex w-full items-center gap-3 rounded-xl border border-primary/30 bg-primary/5 px-4 py-3.5 text-left transition-all hover:border-primary/60 hover:bg-primary/10 active:scale-[0.98]"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl gradient-primary shadow-(--shadow-glow)">
                    <span
                      className="material-symbols-outlined text-lg text-white"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                    >
                      {PLAN_TYPE_ICON[plan.planType ?? 'tutoring']}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-foreground">Start Session</p>
                    <p className="text-xs text-muted">
                      {plan.planType === 'tutoring'
                        ? 'Launch AI tutoring · Socratic method'
                        : 'Open study session'}
                    </p>
                  </div>
                  <span className="material-symbols-outlined text-lg text-primary transition-transform group-hover:translate-x-0.5">
                    arrow_forward
                  </span>
                </button>
              ) : isComingSoon ? (
                <div className="flex items-center gap-3 rounded-xl border border-dashed border-border bg-surface px-4 py-3.5 opacity-70">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-raised">
                    <span className="material-symbols-outlined text-lg text-muted">
                      {PLAN_TYPE_ICON[plan.planType ?? 'exam']}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-foreground">Start Session</p>
                    <p className="text-xs text-faint">
                      Coming soon — {pt.label} mode not yet available
                    </p>
                  </div>
                  <span className="rounded-full bg-warning/10 px-2 py-0.5 text-[10px] font-bold text-warning">
                    Soon
                  </span>
                </div>
              ) : null}

              {/* Mark done toggle (under CTA) */}
              <button
                type="button"
                onClick={() => void handleToggleDone()}
                disabled={isPending}
                className={cn(
                  'mt-2 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-all disabled:opacity-60',
                  plan.status === 'completed'
                    ? 'bg-accent-green/8 text-accent-green hover:bg-accent-green/15'
                    : 'text-muted hover:bg-raised hover:text-foreground',
                )}
              >
                <span
                  className="material-symbols-outlined text-base"
                  style={{ fontVariationSettings: `'FILL' ${plan.status === 'completed' ? 1 : 0}` }}
                >
                  check_circle
                </span>
                {plan.status === 'completed' ? 'Mark as active' : 'Mark as done'}
              </button>
            </div>
          )}

          <form
            onSubmit={(e) => void handleSubmit(e)}
            className={cn('space-y-4 px-6 pb-6', isEdit ? 'pt-3' : 'pt-5')}
          >
            {/* ── Session Type (CREATE only) ── */}
            {!isEdit && (
              <div>
                <div className="mb-2 block text-xs font-semibold text-foreground">Session Type</div>
                <div className="grid grid-cols-4 gap-1.5">
                  {PLAN_TYPES.map((p) => (
                    <button
                      key={p.value}
                      type="button"
                      disabled={isPending}
                      onClick={() => set('planType', p.value)}
                      title={p.desc}
                      className={cn(
                        'flex flex-col items-center gap-1 rounded-xl border py-2.5 text-center transition-all',
                        'focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60',
                        form.planType === p.value ? p.activeClass : p.idleClass,
                      )}
                    >
                      <span
                        className="material-symbols-outlined text-[19px]"
                        style={{
                          fontVariationSettings: `'FILL' ${form.planType === p.value ? 1 : 0}`,
                        }}
                      >
                        {p.icon}
                      </span>
                      <span className="text-[10px] font-bold leading-none">{p.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* ── Title ── */}
            <div>
              <label
                htmlFor="plan-title"
                className="mb-1.5 block text-xs font-semibold text-foreground"
              >
                Title <span className="text-error">*</span>
              </label>
              <input
                id="plan-title"
                type="text"
                value={form.title}
                onChange={(e) => set('title', e.target.value)}
                placeholder={
                  form.planType === 'exam'
                    ? 'e.g. Term 2 Mathematics Exam Practice'
                    : form.planType === 'quickfire'
                      ? 'e.g. 20 Quick Fractions Questions'
                      : form.planType === 'tutoring'
                        ? 'e.g. Fractions — Introduction'
                        : 'e.g. Chapter 4 Review'
                }
                required
                disabled={isPending}
                className={cn(
                  'h-10 w-full rounded-xl border border-border bg-background px-4 text-sm text-foreground',
                  'placeholder:text-faint transition-colors focus:border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary/20',
                  'disabled:opacity-60',
                )}
              />
            </div>

            {/* ── Subject picker ── */}
            <div>
              <div className="mb-1.5 block text-xs font-semibold text-foreground">
                Subject <span className="text-error">*</span>
              </div>
              <button
                type="button"
                disabled={isPending}
                onClick={() => setSubjectOpen((v) => !v)}
                className={cn(
                  'flex h-10 w-full items-center gap-2 rounded-xl border px-3 text-sm transition-all',
                  'hover:brightness-95 focus:outline-none focus:ring-2 focus:ring-primary/20',
                  selectedColor.bg,
                  selectedColor.border,
                  'disabled:opacity-60',
                )}
              >
                <span className={cn('h-2 w-2 rounded-full', selectedColor.dot)} />
                <span className={cn('flex-1 text-left font-semibold', selectedColor.text)}>
                  {selectedSubjectLabel}
                </span>
                <span
                  className="material-symbols-outlined text-sm text-faint"
                  style={{
                    transform: subjectOpen ? 'rotate(180deg)' : 'rotate(0)',
                    transition: 'transform 0.15s',
                  }}
                >
                  expand_more
                </span>
              </button>

              {subjectOpen && (
                <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-xl border border-border bg-surface p-2 shadow-lg">
                  {DIALOG_SUBJECTS.map((s) => {
                    const color = getSubjectColor(s.value);
                    return (
                      <button
                        key={s.value}
                        type="button"
                        onClick={() => {
                          set('subject', s.value);
                          setSubjectOpen(false);
                        }}
                        className={cn(
                          'flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[12px] font-semibold transition-all',
                          form.subject === s.value
                            ? cn(color.bg, color.text, 'ring-1', color.border)
                            : 'text-muted hover:bg-raised hover:text-foreground',
                        )}
                      >
                        <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', color.dot)} />
                        <span className="truncate">{s.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* ── Grade + Duration ── */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="plan-grade"
                  className="mb-1.5 block text-xs font-semibold text-foreground"
                >
                  Grade <span className="text-error">*</span>
                </label>
                <select
                  id="plan-grade"
                  value={form.grade}
                  onChange={(e) => set('grade', e.target.value)}
                  disabled={isPending}
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground transition-colors focus:border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
                >
                  {Array.from({ length: 9 }, (_, i) => i + 1).map((g) => (
                    <option key={g} value={g}>
                      Grade {g}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="mb-1.5 block text-xs font-semibold text-foreground">Duration</div>
                <div className="flex h-10 gap-0.5 rounded-xl border border-border bg-background p-1">
                  {DURATION_OPTIONS.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => set('durationMinutes', String(d))}
                      disabled={isPending}
                      className={cn(
                        'flex-1 rounded-lg py-1 text-xs font-semibold transition-all disabled:opacity-60',
                        form.durationMinutes === String(d)
                          ? 'bg-primary text-white shadow-sm'
                          : 'text-faint hover:text-muted',
                      )}
                    >
                      {d < 60 ? `${d}m` : `${d / 60}h`}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* ── Schedule ── */}
            <div>
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <span className="material-symbols-outlined text-[14px] text-primary">
                  calendar_month
                </span>
                Schedule
                <span className="font-normal text-faint">(optional)</span>
              </div>

              <div className="flex gap-2">
                <input
                  id="plan-scheduled-date"
                  type="date"
                  value={form.scheduledDate}
                  onChange={(e) => set('scheduledDate', e.target.value)}
                  disabled={isPending}
                  className={cn(
                    'h-10 flex-1 rounded-xl border bg-background px-3 text-sm text-foreground',
                    'transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60',
                    isDatePast && form.scheduledDate
                      ? 'border-warning/50 focus:border-warning/70'
                      : 'border-border focus:border-primary/50',
                  )}
                />
                <input
                  type="time"
                  value={form.scheduledTime}
                  onChange={(e) => set('scheduledTime', e.target.value)}
                  disabled={isPending || !form.scheduledDate}
                  className={cn(
                    'h-10 w-[6.5rem] rounded-xl border border-border bg-background px-3 text-sm text-foreground',
                    'transition-colors focus:border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary/20',
                    (!form.scheduledDate || isPending) && 'opacity-40',
                  )}
                />
              </div>

              {/* End time and schedule hints */}
              {form.scheduledDate && (
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                  {form.scheduledTime && endTime && (
                    <span className="flex items-center gap-1 text-[11px] text-muted">
                      <span className="material-symbols-outlined text-[11px]">schedule</span>
                      Ends {endTime}
                    </span>
                  )}
                  {isDatePast && (
                    <span className="flex items-center gap-1 rounded-full bg-warning/10 px-2 py-0.5 text-[10px] font-semibold text-warning">
                      <span className="material-symbols-outlined text-[11px]">history</span>
                      Past date
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      set('scheduledDate', '');
                      set('scheduledTime', '');
                    }}
                    className="ml-auto text-[11px] text-faint transition-colors hover:text-error"
                  >
                    Clear
                  </button>
                </div>
              )}

              {!form.scheduledDate && (
                <p className="mt-1 text-[11px] text-faint">
                  Set a date to place this on the calendar. You can also schedule it later.
                </p>
              )}
            </div>

            {/* Error */}
            {error && (
              <p className="rounded-xl border border-error/20 bg-error/5 px-4 py-2.5 text-xs text-error">
                {error.message}
              </p>
            )}

            {/* ── Actions ── */}
            <div className="flex items-center gap-2 pt-1">
              {/* Delete (edit only) */}
              {isEdit &&
                (confirmDelete ? (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => void handleDelete()}
                      className="flex h-9 items-center gap-1.5 rounded-xl bg-error px-3 text-xs font-bold text-white transition-all hover:bg-error/90 disabled:opacity-60"
                    >
                      {deleteMutation.isPending ? (
                        <span className="material-symbols-outlined animate-spin text-sm">
                          progress_activity
                        </span>
                      ) : (
                        <span className="material-symbols-outlined text-sm">delete_forever</span>
                      )}
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-border text-faint hover:bg-raised hover:text-foreground"
                    >
                      <span className="material-symbols-outlined text-base">close</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    title="Delete plan"
                    disabled={isPending}
                    onClick={() => setConfirmDelete(true)}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border text-faint transition-all hover:border-error/30 hover:bg-error/5 hover:text-error disabled:opacity-60"
                  >
                    <span className="material-symbols-outlined text-base">delete</span>
                  </button>
                ))}

              <div className="flex flex-1 gap-2">
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={isPending}
                  className="h-9 flex-1 rounded-xl border border-border text-sm font-medium text-muted transition-colors hover:bg-raised hover:text-foreground disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending || !form.title.trim()}
                  className={cn(
                    'flex h-9 flex-1 items-center justify-center gap-2 rounded-xl text-sm font-semibold',
                    'transition-all active:scale-[0.97]',
                    isPending || !form.title.trim()
                      ? 'cursor-not-allowed bg-primary/40 text-white'
                      : 'gradient-primary text-white shadow-(--shadow-glow) hover:opacity-90',
                  )}
                >
                  {isPending ? (
                    <>
                      <span className="material-symbols-outlined animate-spin text-base">
                        progress_activity
                      </span>
                      {isEdit ? 'Saving…' : 'Creating…'}
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-base">
                        {isEdit ? 'save' : 'add'}
                      </span>
                      {isEdit ? 'Save' : 'Create'}
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
