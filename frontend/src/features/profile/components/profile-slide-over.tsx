/**
 * ProfileSlideOver — slides in from the right when the avatar is clicked.
 * Shows user info, quick stats, and a sign-out button.
 * Dismisses on outside click or Escape.
 */

import { useEffect, useRef, useCallback } from 'react';
import { Link } from '@tanstack/react-router';

import { cn } from '@/lib/cn';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { useProfile } from '../hooks/useProfile';

interface ProfileSlideOverProps {
  open: boolean;
  onClose: () => void;
}

export function ProfileSlideOver({ open, onClose }: ProfileSlideOverProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const { data: profile, isLoading } = useProfile();
  const signOut = useAuthStore((s) => s.signOut);

  // Close on Escape
  const handleKey = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    },
    [onClose],
  );

  useEffect(() => {
    if (open) document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, handleKey]);

  // Close on click outside
  const handleBackdrop = (e: React.MouseEvent) => {
    if (panelRef.current && !panelRef.current.contains(e.target as Node)) onClose();
  };

  const initials = profile
    ? `${profile.firstName?.[0] ?? ''}${profile.lastName?.[0] ?? ''}`.toUpperCase() || '?'
    : '…';

  const gradeLabel = profile?.grade ? `Grade ${profile.grade}` : null;

  const curriculumLabels: Record<string, string> = {
    cbc_primary: 'CBC Primary',
    cbc_junior_secondary: 'CBC Junior Secondary',
    kcse_secondary: 'KCSE Secondary',
  };

  return (
    <>
      {/* Backdrop */}
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
      <div
        className={cn(
          'fixed inset-0 z-40 bg-black/30 backdrop-blur-[2px] transition-opacity duration-300',
          open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0',
        )}
        onClick={handleBackdrop}
      >
        {/* Panel */}
        <div
          ref={panelRef}
          className={cn(
            'absolute right-0 top-0 h-full w-full max-w-sm border-l border-border bg-surface shadow-xl',
            'flex flex-col transition-transform duration-300 ease-out',
            open ? 'translate-x-0' : 'translate-x-full',
          )}
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-border px-6 py-5">
            <h2 className="text-base font-bold text-foreground">Profile</h2>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-raised hover:text-foreground"
            >
              <span className="material-symbols-outlined text-lg">close</span>
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto">
            {isLoading ? (
              <LoadingSkeleton />
            ) : profile ? (
              <ProfileContent
                initials={initials}
                name={[profile.firstName, profile.lastName].filter(Boolean).join(' ')}
                email={profile.email}
                grade={gradeLabel}
                school={profile.schoolName}
                curriculum={
                  profile.curriculumType ? curriculumLabels[profile.curriculumType] : null
                }
                role={profile.role}
              />
            ) : (
              <div className="flex flex-col items-center gap-3 p-10 text-center text-muted">
                <span className="material-symbols-outlined text-3xl">person_off</span>
                <p className="text-sm">Could not load profile</p>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex flex-col gap-3 border-t border-border p-5">
            <Link
              to="/profile"
              onClick={onClose}
              className={cn(
                'flex w-full items-center justify-center gap-2 rounded-xl border border-border',
                'bg-raised px-4 py-2.5 text-sm font-medium text-foreground',
                'transition-colors hover:bg-sunken',
              )}
            >
              <span className="material-symbols-outlined text-base">manage_accounts</span>
              Edit Profile
            </Link>
            <button
              type="button"
              onClick={() => void signOut()}
              className={cn(
                'flex w-full items-center justify-center gap-2 rounded-xl border border-accent-coral/20',
                'bg-accent-coral-muted px-4 py-3 text-sm font-semibold text-accent-coral',
                'transition-colors hover:bg-accent-coral/15',
              )}
            >
              <span className="material-symbols-outlined text-base">logout</span>
              Sign Out
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

/* ── Profile Content ── */

function ProfileContent({
  initials,
  name,
  email,
  grade,
  school,
  curriculum,
  role,
}: {
  initials: string;
  name: string;
  email: string;
  grade: string | null;
  school: string | null;
  curriculum: string | null;
  role: string;
}) {
  return (
    <div className="space-y-6 p-6">
      {/* Avatar + Name */}
      <div className="flex flex-col items-center gap-3 pb-2">
        <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-primary/12 text-2xl font-bold text-primary ring-4 ring-primary/10">
          {initials}
        </div>
        <div className="text-center">
          <p className="text-lg font-bold text-foreground">{name}</p>
          <p className="text-sm text-muted">{email}</p>
        </div>
        {role === 'admin' && (
          <span className="rounded-full bg-warning-muted px-3 py-1 text-[11px] font-bold text-warning">
            Admin
          </span>
        )}
      </div>

      {/* Info Cards */}
      <div className="space-y-2.5">
        <InfoRow icon="school" label="Grade" value={grade} />
        <InfoRow icon="apartment" label="School" value={school} />
        <InfoRow icon="menu_book" label="Curriculum" value={curriculum} />
      </div>
    </div>
  );
}

function InfoRow({ icon, label, value }: { icon: string; label: string; value: string | null }) {
  if (!value) return null;
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-sunken/40 px-4 py-3">
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-muted">
        <span className="material-symbols-outlined text-base text-primary">{icon}</span>
      </div>
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-faint">{label}</p>
        <p className="text-sm font-medium text-foreground">{value}</p>
      </div>
    </div>
  );
}

/* ── Loading Skeleton ── */

function LoadingSkeleton() {
  return (
    <div className="animate-pulse space-y-6 p-6">
      <div className="flex flex-col items-center gap-3">
        <div className="h-20 w-20 rounded-2xl bg-raised" />
        <div className="h-5 w-32 rounded-lg bg-raised" />
        <div className="h-4 w-48 rounded-lg bg-raised" />
      </div>
      <div className="space-y-2.5">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-14 rounded-xl bg-raised" />
        ))}
      </div>
    </div>
  );
}
