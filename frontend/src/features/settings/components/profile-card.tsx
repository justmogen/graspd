/**
 * ProfileCard — Displays the user's avatar initials, name, email, grade/curriculum
 * badges, and an Edit Profile CTA that navigates to /profile.
 */

import { Link } from '@tanstack/react-router';
import { BadgeCheck, UserPen } from 'lucide-react';

import { cn } from '@/lib/cn';
import { useProfile } from '@/features/profile/hooks/useProfile';
import { Skeleton } from '@/components/ui/skeleton';

// ── Helpers ──────────────────────────────────────────────────────────────────

function gradeLabel(grade: number | null): string | null {
  return grade !== null ? `Grade ${grade}` : null;
}

function curriculumLabel(type: string | null): string | null {
  const map: Record<string, string> = {
    cbc_primary: 'CBC Primary',
    cbc_junior_secondary: 'CBC Junior Sec',
    kcse_secondary: 'KCSE Secondary',
  };
  return type ? (map[type] ?? null) : null;
}

// Skeleton

function ProfileSkeleton() {
  return (
    <div className="flex items-center gap-5">
      <Skeleton className="h-20 w-20 rounded-[32px]" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-5 w-36 rounded-lg" />
        <Skeleton className="h-4 w-48 rounded-lg" />
        <div className="flex gap-2">
          <Skeleton className="h-5 w-16 rounded-full" />
          <Skeleton className="h-5 w-24 rounded-full" />
        </div>
      </div>
    </div>
  );
}

// ── Component ─────────────────────────────────────────────────────────────────

export function ProfileCard() {
  const { data: profile, isLoading } = useProfile();

  if (isLoading) {
    return (
      <div className="glass-card p-5 sm:p-6 md:col-span-8">
        <ProfileSkeleton />
      </div>
    );
  }

  const initials = profile
    ? `${profile.firstName?.[0] ?? ''}${profile.lastName?.[0] ?? ''}`.toUpperCase() || '?'
    : '?';

  const fullName = profile ? [profile.firstName, profile.lastName].filter(Boolean).join(' ') : null;

  return (
    <div className="glass-card rounded-[24px] p-5 sm:p-6 lg:p-8 md:col-span-8">
      <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
        {/* Avatar */}
        <div
          aria-label={`Avatar for ${fullName ?? 'user'}`}
          className={cn(
            'relative flex h-20 w-20 shrink-0 items-center justify-center rounded-[32px]',
            'bg-linear-to-br from-primary via-info to-success p-0.75 shadow-(--shadow-glow)',
          )}
        >
          <div className="flex h-full w-full items-center justify-center rounded-[29px] bg-surface text-2xl font-extrabold text-foreground">
            {initials}
          </div>
          <span className="absolute -left-1 -top-1 h-2.5 w-2.5 rounded-full bg-primary" />
          <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-info" />
          <span className="absolute -left-1 -bottom-1 h-2.5 w-2.5 rounded-full bg-error" />
          <span className="absolute -right-1 -bottom-1 h-2.5 w-2.5 rounded-full bg-success" />
        </div>

        {/* Info + CTA */}
        <div className="flex w-full flex-1 flex-col items-center gap-4 text-center sm:flex-row sm:items-start sm:justify-between sm:text-left">
          <div className="min-w-0">
            <h3 className="text-xl font-bold text-foreground">{fullName ?? 'Your Account'}</h3>
            <p className="truncate text-sm text-muted">{profile?.email ?? ''}</p>

            {/* Badges */}
            <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
              {gradeLabel(profile?.grade ?? null) && (
                <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold uppercase tracking-wide text-primary">
                  {gradeLabel(profile?.grade ?? null)}
                </span>
              )}
              {curriculumLabel(profile?.curriculumType ?? null) && (
                <span className="inline-flex items-center gap-1 rounded-full bg-raised px-3 py-1 text-xs font-semibold text-muted">
                  {curriculumLabel(profile?.curriculumType ?? null)}
                </span>
              )}
              {profile?.role === 'admin' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-warning-muted px-3 py-1 text-xs font-bold uppercase tracking-wide text-warning">
                  <BadgeCheck size={11} />
                  Admin
                </span>
              )}
            </div>
          </div>

          {/* Edit Profile CTA */}
          <Link
            to="/profile"
            className={cn(
              'inline-flex shrink-0 items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-inverse',
              'bg-primary text-white hover:bg-primary-strong',
            )}
          >
            <UserPen size={15} />
            Edit Profile
          </Link>
        </div>
      </div>
    </div>
  );
}
