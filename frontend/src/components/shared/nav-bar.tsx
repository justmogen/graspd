import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { cn } from '../../lib/cn';
import { useProfile } from '../../features/profile/hooks/useProfile';
import { ProfileSlideOver } from '../../features/profile/components/profile-slide-over';

export function NavBar({ title }: { title?: string }) {
  return (
    <>
      {/* Spacer to prevent content overlap */}
      <div className="h-19 w-full shrink-0" />

      {/* 2026 Glassmorphic Header */}
      <header
        className={cn(
          'fixed top-0 left-0 right-0 z-50 flex h-19 items-center justify-between lg:left-16',
          'bg-transparent px-6 backdrop-blur-2xl backdrop-saturate-[1.2]',
          'border-b border-border/40 shadow-[0_1px_2px_rgba(0,0,0,0.02)]',
          'transition-all duration-500 ease-out',
        )}
      >
        {/* Left: Brand Identity */}
        <Link
          to="/tutoring"
          className="group flex items-center gap-3 rounded-xl outline-none transition-all focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4"
          aria-label="Back to tutoring"
        >
          <div
            className={cn(
              'flex h-11 w-11 items-center justify-center rounded-2xl',
              'bg-linear-to-br from-primary/80 to-primary',
              'shadow-md shadow-primary/30',
              'ring-1 ring-white/20', // Subtle inner border for a glossy edge
              'transition-all duration-300 ease-out',
              'group-hover:scale-105 group-hover:shadow-[0_6px_20px_0_rgba(var(--primary),0.5)] group-active:scale-95',
            )}
          >
            <span className="text-xl font-bold tracking-tighter text-inverse">G</span>
          </div>
          <span className="hidden font-display text-2xl font-bold tracking-tight text-foreground drop-shadow-sm md:flex">
            Graspd
          </span>
        </Link>

        {/* Center: Dynamic Title (Pill Design) */}
        {title && (
          <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            <div className="flex items-center justify-center rounded-full border border-border/80 bg-raised/50 px-4 py-1.5 shadow-sm backdrop-blur-md">
              <span className="max-w-32.5 truncate text-[14px] font-semibold tracking-tight text-foreground sm:max-w-75 sm:text-[15px]">
                {title}
              </span>
            </div>
          </div>
        )}

        {/* Right: Actions */}
        <div className="flex items-center gap-4">
          <ProfileDropdownButton
            size="md"
            className={cn(
              'h-11 w-11 rounded-[14px] text-base',
              'shadow-sm ring-1 ring-border/80',
              'transition-all duration-300 ease-out',
              'hover:scale-105 hover:shadow-md hover:ring-primary/50',
              'focus-visible:ring-primary focus-visible:ring-offset-2',
            )}
          />
        </div>
      </header>
    </>
  );
}

function ProfileDropdownButton({
  size = 'md',
  className,
}: {
  size?: 'sm' | 'md';
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const { data: profile } = useProfile();

  const initials = profile
    ? `${profile.firstName?.[0] ?? ''}${profile.lastName?.[0] ?? ''}`.toUpperCase() || '?'
    : '...';

  const sizeClass = size === 'sm' ? 'h-8 w-8 text-xs' : 'h-10 w-10 text-sm';

  return (
    <>
      <button
        type="button"
        aria-label="Open profile panel"
        onClick={() => setOpen(true)}
        className={cn(
          'flex items-center justify-center rounded-full bg-primary/15 font-bold text-primary',
          'ring-1 ring-border/80 transition-all hover:bg-primary/25',
          sizeClass,
          className,
        )}
      >
        {initials}
      </button>

      <ProfileSlideOver open={open} onClose={() => setOpen(false)} />
    </>
  );
}
