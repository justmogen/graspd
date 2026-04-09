/**
 * ProfileSlideOver — slides in from the right when the avatar is clicked.
 * Shows user info, quick stats, and a sign-out button.
 * Dismisses on outside click or Escape.
 */

import { Link } from '@tanstack/react-router';
import { BookOpen, Building2, GraduationCap, LogOut, UserRoundPen, UserX } from 'lucide-react';
import type { ElementType } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { cn } from '@/lib/cn';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { useProfile } from '../hooks/useProfile';
import { Skeleton } from '@/components/ui/skeleton';

interface ProfileSlideOverProps {
  open: boolean;
  onClose: () => void;
}

export function ProfileSlideOver({ open, onClose }: ProfileSlideOverProps) {
  const { data: profile, isLoading } = useProfile();
  const signOut = useAuthStore((s) => s.signOut);

  // Native Sheet handles escape key automatically.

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
    <Sheet open={open} onOpenChange={(val) => !val && onClose()}>
      <SheetContent className="w-full max-w-sm p-0 flex flex-col border-l border-border bg-surface shadow-xl outline-none">
        <SheetHeader className="flex flex-row items-center justify-between border-b border-border px-6 py-5 m-0 space-y-0 text-left">
          <SheetTitle className="text-base font-bold text-foreground">Profile</SheetTitle>
          <SheetDescription className="sr-only">Your account and profile details.</SheetDescription>
        </SheetHeader>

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
              curriculum={profile.curriculumType ? curriculumLabels[profile.curriculumType] : null}
              role={profile.role}
            />
          ) : (
            <div className="flex flex-col items-center gap-3 p-10 text-center text-muted">
              <UserX className="h-8 w-8" />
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
            <UserRoundPen className="h-4 w-4" />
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
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </SheetContent>
    </Sheet>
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
        <InfoRow icon={GraduationCap} label="Grade" value={grade} />
        <InfoRow icon={Building2} label="School" value={school} />
        <InfoRow icon={BookOpen} label="Curriculum" value={curriculum} />
      </div>
    </div>
  );
}

function InfoRow({
  icon: Icon,
  label,
  value,
}: {
  icon: ElementType;
  label: string;
  value: string | null;
}) {
  if (!value) return null;
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-sunken/40 px-4 py-3">
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-muted">
        <Icon className="h-4 w-4 text-primary" />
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
    <div className="space-y-6 p-6">
      <div className="flex flex-col items-center gap-3">
        <Skeleton className="h-20 w-20 rounded-2xl" />
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-4 w-48" />
      </div>
      <div className="space-y-2.5">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-14 rounded-xl" />
        ))}
      </div>
    </div>
  );
}
