/**
 * ProfilePage.tsx — Full-page profile editor.
 *
 * Sections
 *   1. Personal    — firstName, lastName, email (read-only)
 *   2. Academic    — schoolName, grade + derived CBC curriculum chip
 *   3. Account     — read-only metadata (createdAt, lastActiveAt, onboarding)
 *
 * State logic  → profile-editor.ts
 * Config data  → profile-config.ts
 * Server hooks → hooks/useProfile.ts
 */

import { useEffect, useReducer } from 'react';

import { cn } from '@/lib/cn';
import { useProfile, useUpdateProfile } from '../hooks/useProfile';
import type { StudentProfile } from '../types';

import { editorReducer, EMPTY_FORM, profileToForm, isDirty, buildPayload } from './profile-editor';
import { deriveCurriculumLabel } from './profile-config';
import { DangerZone } from './delete-account-modal';
import { AppNavRail } from '@/components/shared/app-nav-rail';
import { MobileNavOrb } from '@/components/shared/mobile-nav-orb';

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
    <div className="flex min-h-screen bg-background">
      <AppNavRail active="profile" className="hidden lg:flex" />
      <MobileNavOrb active="profile" />

      <div className="flex min-w-0 flex-1 flex-col">
        <main className="mx-auto w-full max-w-6xl px-3 py-6 pb-28 sm:px-4 sm:py-8 sm:pb-24 lg:px-8 lg:pt-10">
          <div className="mb-5 sm:mb-6">
            <h1 className="font-display text-xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              My Profile
            </h1>
            <p className="mt-1 text-xs text-muted sm:text-sm">
              Manage your account details and academic profile.
            </p>
          </div>
          {isLoading || !profile ? (
            <PageSkeleton />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-12">
              <div className="lg:col-span-8 flex flex-col gap-6">
                <ProfileHeader profile={profile} initials={initials} />

                <Section icon="person" title="Personal" description="Your name and email address">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                  </div>
                  <Field label="Email">
                    <ReadOnlyField value={profile.email} />
                  </Field>
                </Section>

                <Section icon="school" title="Academic" description="Your school and current grade">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_220px]">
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
                  </div>
                </Section>
              </div>

              <div className="lg:col-span-4 flex flex-col gap-6 lg:sticky lg:top-6 lg:self-start">
                <Section icon="info" title="Account" description="Read-only account information">
                  <div className="grid grid-cols-1 gap-2.5">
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
            </div>
          )}
        </main>
      </div>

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
    <div className="flex items-center gap-4 rounded-[24px] border border-border bg-linear-to-br from-surface via-background to-raised/60 px-4 py-4 sm:gap-5 sm:px-6 sm:py-5">
      <div className="relative flex h-15 w-15 shrink-0 items-center justify-center rounded-[28px] bg-linear-to-br from-primary via-info to-success p-0.75 shadow-(--shadow-glow) sm:h-18 sm:w-18 sm:rounded-[32px]">
        <div className="flex h-full w-full items-center justify-center rounded-[25px] bg-surface text-lg font-black text-foreground sm:rounded-[29px] sm:text-xl">
          {initials}
        </div>
        <span className="absolute -left-1 -top-1 h-2.5 w-2.5 rounded-full bg-primary" />
        <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-info" />
        <span className="absolute -left-1 -bottom-1 h-2.5 w-2.5 rounded-full bg-error" />
        <span className="absolute -right-1 -bottom-1 h-2.5 w-2.5 rounded-full bg-success" />
      </div>
      <div className="min-w-0">
        <p className="truncate text-base font-bold text-foreground sm:text-lg">
          {[profile.firstName, profile.lastName].filter(Boolean).join(' ')}
        </p>
        <p className="truncate text-xs text-muted sm:text-sm">{profile.email}</p>
      </div>
      {profile.role === 'admin' && (
        <span className="ml-auto shrink-0 rounded-full bg-warning-muted px-2.5 py-1 text-[10px] font-bold text-warning sm:px-3 sm:text-[11px]">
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
        'flex flex-col items-start gap-3 px-4 py-3 transition-all duration-300 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5 sm:py-4',
        dirty ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-full opacity-0',
      )}
    >
      <span className="text-xs text-muted sm:text-sm">You have unsaved changes</span>
      <div className="flex w-full items-center gap-2 sm:w-auto sm:gap-3">
        <button
          type="button"
          onClick={onDiscard}
          className="h-9 flex-1 rounded-lg border border-border px-4 text-sm font-medium text-muted transition-colors hover:bg-raised hover:text-foreground sm:flex-none"
        >
          Discard
        </button>
        <button
          type="button"
          onClick={onSave}
          disabled={saving}
          className={cn(
            'flex h-9 flex-1 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-inverse sm:flex-none',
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
      <div className="flex items-start gap-3 border-b border-border px-4 py-4 sm:px-6 sm:py-5">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-muted">
          <span className="material-symbols-outlined text-[20px] text-primary">{icon}</span>
        </div>
        <div>
          <h2 className="text-sm font-bold text-foreground">{title}</h2>
          <p className="mt-0.5 text-xs text-muted">{description}</p>
        </div>
      </div>
      <div className="flex flex-col gap-4 px-4 py-4 sm:gap-5 sm:px-6 sm:py-5">{children}</div>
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
      <label className="text-[11px] font-semibold uppercase tracking-wider text-faint sm:text-xs">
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
    <div className="flex flex-wrap items-center gap-2">
      <input
        type="number"
        min={1}
        max={12}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="1 – 12"
        className={cn(inputCls, 'w-22')}
      />
      {curriculum && (
        <span className="max-w-34 truncate rounded-full bg-primary-muted px-3 py-1 text-xs font-semibold text-primary">
          {curriculum}
        </span>
      )}
    </div>
  );
}

// ─── Read-only display ────────────────────────────────────────────────────────

function MetaRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-sunken/40 px-3 py-2.5 sm:px-4 sm:py-3">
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
