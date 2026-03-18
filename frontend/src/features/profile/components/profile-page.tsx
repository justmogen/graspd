/**
 * ProfilePage.tsx — Full-page profile editor.
 *
 * Sections
 *   1. Personal    — firstName, lastName, email (read-only)
 *   2. Academic    — schoolName, grade + derived CBC curriculum chip
 *   3. Preferences — learningGoal (3-card picker), defaultMode (toggle)
 *   4. Account     — read-only metadata (createdAt, lastActiveAt, onboarding)
 *
 * State logic  → profile-editor.ts
 * Config data  → profile-config.ts
 * Server hooks → hooks/useProfile.ts
 */

import { useEffect, useReducer } from 'react';
import { Link } from '@tanstack/react-router';

import { cn } from '@/lib/cn';
import { useProfile, useUpdateProfile } from '../hooks/useProfile';
import type { StudentProfile } from '../types';

import { editorReducer, EMPTY_FORM, profileToForm, isDirty, buildPayload } from './profile-editor';
import { deriveCurriculumLabel, GOAL_OPTIONS, MODE_OPTIONS } from './profile-config';
import { DangerZone } from './delete-account-modal';

// ─── Page ─────────────────────────────────────────────────────────────────────

export function ProfilePage() {
  const { data: profile, isLoading } = useProfile();
  const updateMutation = useUpdateProfile();

  const [editor, dispatch] = useReducer(editorReducer, { current: EMPTY_FORM, saved: null });
  const { current: form, saved: savedForm } = editor;

  // Initialise once the profile query resolves. Guard prevents re-init on
  // subsequent renders (e.g. after the mutation invalidates the query).
  useEffect(() => {
    if (profile && !savedForm) {
      dispatch({ type: 'init', initial: profileToForm(profile) });
    }
  }, [profile, savedForm]);

  const dirty = savedForm ? isDirty(savedForm, form) : false;
  const gradeNum = parseInt(form.grade, 10);
  const curriculum = deriveCurriculumLabel(isNaN(gradeNum) ? null : gradeNum);
  const initials = profile
    ? `${profile.firstName?.[0] ?? ''}${profile.lastName?.[0] ?? ''}`.toUpperCase() || '?'
    : '…';

  const handleSave = async () => {
    if (!savedForm || !dirty) return;
    const updated = await updateMutation.mutateAsync(buildPayload(savedForm, form));
    dispatch({ type: 'saved', updated: profileToForm(updated) });
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <div className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-border bg-background/95 px-6 backdrop-blur-sm">
        <div />
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-muted">Profile</span>
          <Link
            to="/dashboard"
            className="flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-muted transition-colors hover:bg-raised hover:text-foreground"
          >
            <span className="material-symbols-outlined text-base">arrow_back</span>
            Back
          </Link>
        </div>
      </div>

      <main className="mx-auto w-full max-w-2xl px-4 py-8 pb-24">
        {isLoading || !profile ? (
          <PageSkeleton />
        ) : (
          <div className="flex flex-col gap-6">
            <ProfileHeader profile={profile} initials={initials} />

            <Section icon="person" title="Personal" description="Your name and email address">
              <Field label="First name" required>
                <TextInput
                  value={form.firstName}
                  onChange={(v) => dispatch({ type: 'set', field: 'firstName', value: v })}
                  placeholder="First name"
                  maxLength={100}
                />
              </Field>
              <Field label="Last name">
                <TextInput
                  value={form.lastName}
                  onChange={(v) => dispatch({ type: 'set', field: 'lastName', value: v })}
                  placeholder="Last name (optional)"
                  maxLength={100}
                />
              </Field>
              <Field label="Email">
                <ReadOnlyField value={profile.email} />
              </Field>
            </Section>

            <Section icon="school" title="Academic" description="Your school and current grade">
              <Field label="School name">
                <TextInput
                  value={form.schoolName}
                  onChange={(v) => dispatch({ type: 'set', field: 'schoolName', value: v })}
                  placeholder="School name (optional)"
                  maxLength={200}
                />
              </Field>
              <Field label="Grade">
                <GradeInput
                  value={form.grade}
                  onChange={(v) => dispatch({ type: 'set', field: 'grade', value: v })}
                  curriculum={curriculum}
                />
              </Field>
            </Section>

            <Section
              icon="target"
              title="Learning Preferences"
              description="Set your study goal and default session mode"
            >
              <Field label="Learning goal">
                <GoalSelector
                  selected={form.learningGoal}
                  onSelect={(id) => dispatch({ type: 'setLearningGoal', value: id })}
                />
              </Field>
              <Field
                label="Default session mode"
                hint="Override the mode auto-selected at the start of each session"
              >
                <ModeSelector
                  selected={form.defaultMode}
                  onSelect={(id) => dispatch({ type: 'setDefaultMode', value: id })}
                />
              </Field>
            </Section>

            <Section icon="info" title="Account" description="Read-only account information">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <MetaRow
                  icon="calendar_today"
                  label="Member since"
                  value={formatDate(profile.createdAt)}
                />
                {profile.lastActiveAt && (
                  <MetaRow
                    icon="schedule"
                    label="Last active"
                    value={formatDate(profile.lastActiveAt)}
                  />
                )}
                {profile.onboardingCompletedAt && (
                  <MetaRow
                    icon="task_alt"
                    label="Onboarding"
                    value={formatDate(profile.onboardingCompletedAt)}
                  />
                )}
              </div>
            </Section>

            <DangerZone />
          </div>
        )}
      </main>

      <SaveBar
        dirty={dirty}
        saving={updateMutation.isPending}
        onSave={() => void handleSave()}
        onDiscard={() => dispatch({ type: 'discard' })}
      />
    </div>
  );
}

// ─── Header ───────────────────────────────────────────────────────────────────

function ProfileHeader({ profile, initials }: { profile: StudentProfile; initials: string }) {
  return (
    <div className="flex items-center gap-5 rounded-2xl border border-border bg-surface px-6 py-5">
      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-primary/12 text-xl font-bold text-primary ring-4 ring-primary/10">
        {initials}
      </div>
      <div className="min-w-0">
        <p className="truncate text-lg font-bold text-foreground">
          {[profile.firstName, profile.lastName].filter(Boolean).join(' ')}
        </p>
        <p className="truncate text-sm text-muted">{profile.email}</p>
      </div>
      {profile.role === 'admin' && (
        <span className="ml-auto shrink-0 rounded-full bg-warning-muted px-3 py-1 text-[11px] font-bold text-warning">
          Admin
        </span>
      )}
    </div>
  );
}

// ─── Save bar ─────────────────────────────────────────────────────────────────

function SaveBar({
  dirty,
  saving,
  onSave,
  onDiscard,
}: {
  dirty: boolean;
  saving: boolean;
  onSave: () => void;
  onDiscard: () => void;
}) {
  return (
    <div
      className={cn(
        'fixed inset-x-0 bottom-0 z-20 border-t border-border bg-surface/80 backdrop-blur-lg',
        'flex items-center justify-between gap-4 px-5 py-4 transition-all duration-300',
        dirty ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-full opacity-0',
      )}
    >
      <span className="text-sm text-muted">You have unsaved changes</span>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onDiscard}
          className="h-9 rounded-lg border border-border px-4 text-sm font-medium text-muted transition-colors hover:bg-raised hover:text-foreground"
        >
          Discard
        </button>
        <button
          type="button"
          onClick={onSave}
          disabled={saving}
          className={cn(
            'flex h-9 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-inverse',
            'transition-all hover:bg-primary-hover active:scale-[0.97]',
            'disabled:cursor-not-allowed disabled:opacity-60',
          )}
        >
          {saving ? (
            <>
              <span className="material-symbols-outlined animate-spin text-base">
                progress_activity
              </span>
              Saving…
            </>
          ) : (
            <>
              <span className="material-symbols-outlined text-base">save</span>
              Save changes
            </>
          )}
        </button>
      </div>
    </div>
  );
}

// ─── Section + Field primitives ───────────────────────────────────────────────

function Section({
  icon,
  title,
  description,
  children,
}: {
  icon: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-border bg-surface">
      <div className="flex items-start gap-3 border-b border-border px-6 py-5">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-muted">
          <span className="material-symbols-outlined text-[20px] text-primary">{icon}</span>
        </div>
        <div>
          <h2 className="text-sm font-bold text-foreground">{title}</h2>
          <p className="mt-0.5 text-xs text-muted">{description}</p>
        </div>
      </div>
      <div className="flex flex-col gap-5 px-6 py-5">{children}</div>
    </div>
  );
}

function Field({
  label,
  required,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label className="text-xs font-semibold uppercase tracking-wider text-faint">
        {label}
        {required && <span className="ml-0.5 text-accent-coral">*</span>}
      </label>
      {children}
      {hint && <p className="text-[11px] text-faint">{hint}</p>}
    </div>
  );
}

// ─── Input widgets ────────────────────────────────────────────────────────────

const inputCls = cn(
  'h-10 rounded-xl border border-border bg-background px-4 text-sm text-foreground',
  'placeholder:text-faint transition-colors',
  'focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-border-focus',
);

function TextInput({
  value,
  onChange,
  placeholder,
  maxLength,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  maxLength?: number;
}) {
  return (
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      maxLength={maxLength}
      className={cn(inputCls, 'w-full')}
    />
  );
}

function ReadOnlyField({ value }: { value: string }) {
  return (
    <div className="flex h-10 items-center rounded-xl border border-border bg-sunken px-4 text-sm text-muted">
      {value}
      <span className="material-symbols-outlined ml-auto text-sm text-faint">lock</span>
    </div>
  );
}

function GradeInput({
  value,
  onChange,
  curriculum,
}: {
  value: string;
  onChange: (v: string) => void;
  curriculum: string | null;
}) {
  return (
    <div className="flex items-center gap-3">
      <input
        type="number"
        min={1}
        max={12}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="1 – 12"
        className={cn(inputCls, 'w-28')}
      />
      {curriculum && (
        <span className="rounded-full bg-primary-muted px-3 py-1 text-xs font-semibold text-primary">
          {curriculum}
        </span>
      )}
    </div>
  );
}

// ─── Preference selectors ─────────────────────────────────────────────────────

function GoalSelector({
  selected,
  onSelect,
}: {
  selected: StudentProfile['learningGoal'];
  onSelect: (id: NonNullable<StudentProfile['learningGoal']>) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {GOAL_OPTIONS.map(({ id, label, description, icon: Icon }) => {
        const active = selected === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelect(id)}
            aria-pressed={active}
            className={cn(
              'group relative flex flex-col gap-2 rounded-xl border p-4 text-left',
              'transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97]',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
              active
                ? 'border-primary bg-primary-muted shadow-glow'
                : 'border-border bg-background hover:border-border-hover hover:bg-raised',
            )}
          >
            {active && (
              <span className="absolute right-2.5 top-2.5 material-symbols-outlined text-sm text-primary">
                check_circle
              </span>
            )}
            <div
              className={cn(
                'flex h-9 w-9 items-center justify-center rounded-lg transition-colors',
                active ? 'bg-primary/20' : 'bg-sunken group-hover:bg-primary/10',
              )}
            >
              <Icon
                size={18}
                className={cn(active ? 'text-primary' : 'text-muted group-hover:text-primary')}
              />
            </div>
            <p className="text-sm font-bold text-foreground">{label}</p>
            <p className="text-xs leading-snug text-muted">{description}</p>
          </button>
        );
      })}
    </div>
  );
}

function ModeSelector({
  selected,
  onSelect,
}: {
  selected: StudentProfile['defaultMode'];
  onSelect: (id: NonNullable<StudentProfile['defaultMode']>) => void;
}) {
  return (
    <div className="flex gap-3">
      {MODE_OPTIONS.map(({ id, label, icon, description }) => {
        const active = selected === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelect(id)}
            aria-pressed={active}
            className={cn(
              'flex flex-1 items-center gap-3 rounded-xl border px-4 py-3 text-left',
              'transition-all duration-200 active:scale-[0.97]',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
              active
                ? 'border-primary bg-primary-muted'
                : 'border-border bg-background hover:border-border-hover hover:bg-raised',
            )}
          >
            <div
              className={cn(
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                active ? 'bg-primary/20' : 'bg-sunken',
              )}
            >
              <span
                className={cn(
                  'material-symbols-outlined text-base',
                  active ? 'text-primary' : 'text-muted',
                )}
              >
                {icon}
              </span>
            </div>
            <div className="min-w-0">
              <p className={cn('text-sm font-bold', active ? 'text-primary' : 'text-foreground')}>
                {label}
              </p>
              <p className="text-xs text-muted">{description}</p>
            </div>
          </button>
        );
      })}
    </div>
  );
}

// ─── Read-only display ────────────────────────────────────────────────────────

function MetaRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-sunken/40 px-4 py-3">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-raised">
        <span className="material-symbols-outlined text-base text-faint">{icon}</span>
      </div>
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-wider text-faint">{label}</p>
        <p className="text-sm font-medium text-muted">{value}</p>
      </div>
    </div>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function PageSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-6">
      <div className="flex items-center gap-5 rounded-2xl border border-border bg-surface px-6 py-5">
        <div className="h-16 w-16 rounded-2xl bg-raised" />
        <div className="flex flex-col gap-2">
          <div className="h-5 w-36 rounded-lg bg-raised" />
          <div className="h-4 w-52 rounded-lg bg-raised" />
        </div>
      </div>
      {[1, 2, 3].map((i) => (
        <div key={i} className="rounded-2xl border border-border bg-surface">
          <div className="flex items-center gap-3 border-b border-border px-6 py-5">
            <div className="h-9 w-9 rounded-lg bg-raised" />
            <div className="flex flex-col gap-1.5">
              <div className="h-4 w-24 rounded-lg bg-raised" />
              <div className="h-3 w-40 rounded-lg bg-raised" />
            </div>
          </div>
          <div className="flex flex-col gap-5 px-6 py-5">
            <div className="h-10 rounded-xl bg-raised" />
            {i < 3 && <div className="h-10 rounded-xl bg-raised" />}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Utilities ────────────────────────────────────────────────────────────────

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-KE', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
