import { useState } from 'react';
import { Link, useMatchRoute } from '@tanstack/react-router';
import { GraduationCap, User, Settings, Plus, X } from 'lucide-react';

import { cn } from '@/lib/cn';

type MobileNavKey = 'tutoring' | 'profile' | 'settings';

const PRIMARY_ITEMS = [
  { key: 'tutoring' as const, label: 'Ask & Solve', to: '/tutoring' as const, icon: GraduationCap },
  { key: 'profile' as const, label: 'Profile', to: '/profile' as const, icon: User },
  { key: 'settings' as const, label: 'Settings', to: '/settings' as const, icon: Settings },
];

interface MobileNavOrbProps {
  active?: MobileNavKey;
  className?: string;
}

export function MobileNavOrb({ active, className }: MobileNavOrbProps) {
  const [open, setOpen] = useState(false);
  const matchRoute = useMatchRoute();
  const isOpen = open;

  return (
    <div
      className={cn(
        'fixed right-4 top-[max(0.75rem,env(safe-area-inset-top))] z-50 transition-all duration-250 ease-out lg:hidden',
        'translate-y-0 opacity-100',
        className,
      )}
    >
      <button
        type="button"
        aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
        aria-expanded={isOpen}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          'group relative flex h-9 w-9 items-center justify-center rounded-xl border border-border/70',
          'bg-linear-to-br from-surface via-raised/90 to-primary-muted text-foreground backdrop-blur-xl',
          'shadow-[0_10px_28px_-10px_rgba(0,0,0,0.35)] transition-all duration-300',
          'hover:scale-105 active:scale-95',
        )}
      >
        <span
          className={cn(
            'absolute inset-0 rounded-xl bg-linear-to-br from-primary/8 via-info/8 to-success/10 transition-opacity duration-300',
            isOpen ? 'opacity-100' : 'opacity-40 group-hover:opacity-80',
          )}
        />
        {isOpen ? <X className="relative h-4 w-4" /> : <Plus className="relative h-4 w-4" />}
      </button>

      <div
        className={cn(
          'absolute right-0 top-full mt-2 w-56 rounded-[22px] border border-border/70 bg-surface/92 p-2.5 shadow-[0_12px_30px_-12px_rgba(0,0,0,0.25)] backdrop-blur-xl transition-all duration-300',
          isOpen ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-1 opacity-0',
        )}
        aria-hidden={!isOpen}
      >
        <div className="space-y-1">
          {PRIMARY_ITEMS.map(({ key, label, to, icon: Icon }) => {
            const isActive = Boolean(matchRoute({ to })) || active === key;

            return (
              <Link
                key={to}
                to={to}
                onClick={() => setOpen(false)}
                className={cn(
                  'flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition-all',
                  isActive
                    ? 'bg-primary-muted text-primary'
                    : 'text-muted hover:bg-raised hover:text-foreground',
                )}
              >
                <span
                  className={cn(
                    'flex h-7 w-7 items-center justify-center rounded-lg',
                    isActive ? 'bg-primary/15' : 'bg-sunken',
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="font-semibold tracking-tight">{label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
