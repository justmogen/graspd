import { Link } from '@tanstack/react-router';
import { cn } from '@/lib/cn';
import { ProfileDropdownButton } from './profile-dropdown-button';

export function NavBar({ title }: { title?: string }) {
  return (
    <>
      {/* Spacer to prevent content overlap */}
      <div className="h-[76px] w-full shrink-0" />

      {/* 2026 Glassmorphic Header */}
      <header
        className={cn(
          'fixed inset-x-0 top-0 z-50 flex h-[76px] items-center justify-between',
          'bg-transparent px-6 backdrop-blur-2xl backdrop-saturate-[1.2]',
          'border-b border-border/40 shadow-[0_1px_2px_rgba(0,0,0,0.02)]',
          'transition-all duration-500 ease-out',
        )}
      >
        {/* Left: Brand Identity */}
        <Link
          to="/dashboard"
          className="group flex items-center gap-3 rounded-xl outline-none transition-all focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4"
          aria-label="Back to dashboard"
        >
          <div
            className={cn(
              'flex h-11 w-11 items-center justify-center rounded-[16px]',
              'bg-gradient-to-br from-primary/80 to-primary',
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
              <span className="max-w-[130px] truncate text-[14px] font-semibold tracking-tight text-foreground sm:max-w-[300px] sm:text-[15px]">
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
