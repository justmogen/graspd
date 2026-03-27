import { Link, useMatchRoute } from '@tanstack/react-router';
import { GraduationCap, User, Settings } from 'lucide-react';

import { cn } from '@/lib/cn';

type RailKey = 'tutoring' | 'profile' | 'settings';

type RailItem = {
  key: RailKey;
  label: string;
  to: '/tutoring' | '/profile' | '/settings';
  icon: React.ElementType;
};

const RAIL_ITEMS: RailItem[] = [
  { key: 'tutoring', label: 'Ask and Solve', to: '/tutoring', icon: GraduationCap },
];

const ACCOUNT_ITEMS: RailItem[] = [
  { key: 'profile', label: 'Profile', to: '/profile', icon: User },
  { key: 'settings', label: 'Settings', to: '/settings', icon: Settings },
];

const railButtonClass = (isActive: boolean) =>
  cn(
    'flex h-11 w-11 items-center justify-center rounded-2xl transition-all duration-300 scale-95 active:scale-90',
    isActive
      ? 'bg-primary/10 text-primary shadow-sm'
      : 'text-muted hover:bg-sunken hover:text-foreground',
  );

interface AppNavRailProps {
  active?: RailKey;
  className?: string;
}

export function AppNavRail({ active, className }: AppNavRailProps) {
  const matchRoute = useMatchRoute();

  return (
    <aside
      className={cn(
        'sticky top-0 self-start flex h-screen w-16 shrink-0 flex-col items-center py-6 bg-surface/80 backdrop-blur-xl z-30',
        className,
      )}
      aria-label="Primary navigation"
    >
      <Link to="/tutoring" aria-label="Go to tutoring" title="Graspd">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-white shadow-(--shadow-glow)">
          <span className="text-lg font-bold tracking-tight">G</span>
        </div>
      </Link>

      <nav className="mt-8 flex flex-1 flex-col items-center gap-3" aria-label="Main sections">
        {RAIL_ITEMS.map(({ key, label, to, icon: Icon }) => {
          const isActive = Boolean(matchRoute({ to })) || active === key;

          return (
            <Link key={to} to={to} title={label} className={railButtonClass(isActive)}>
              <Icon className="h-5 w-5" strokeWidth={2.3} />
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto flex flex-col items-center gap-2">
        <div className="mb-1 h-px w-9 rounded-full bg-border/70" />
        {ACCOUNT_ITEMS.map(({ key, label, to, icon: Icon }) => {
          const isActive = Boolean(matchRoute({ to })) || active === key;

          return (
            <Link key={to} to={to} title={label} className={railButtonClass(isActive)}>
              <Icon className="h-5 w-5" strokeWidth={2.3} />
            </Link>
          );
        })}
      </div>
    </aside>
  );
}
