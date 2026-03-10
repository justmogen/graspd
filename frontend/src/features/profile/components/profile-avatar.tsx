/**
 * Avatar button that opens the ProfileSlideOver.
 * Self-contained: owns the open/close state so consumers just drop it in.
 */

import { useState } from 'react';

import { cn } from '@/lib/cn';
import { useProfile } from '../hooks/useProfile';
import { ProfileSlideOver } from './profile-slide-over';

export function ProfileAvatar({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const { data: profile } = useProfile();

  const initials = profile
    ? `${profile.firstName?.[0] ?? ''}${profile.lastName?.[0] ?? ''}`.toUpperCase() || '?'
    : '…';

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open profile"
        className={cn(
          'flex h-9 w-9 items-center justify-center rounded-xl',
          'bg-primary/10 text-sm font-bold text-primary ring-2 ring-primary/15',
          'transition-all hover:ring-primary/30 hover:bg-primary/15 active:scale-95',
          className,
        )}
      >
        {initials}
      </button>
      <ProfileSlideOver open={open} onClose={() => setOpen(false)} />
    </>
  );
}
