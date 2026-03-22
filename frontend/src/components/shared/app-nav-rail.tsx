import { Link, useMatchRoute } from '@tanstack/react-router';
import { Home, SlidersHorizontal, FolderKanban, GraduationCap, Zap } from 'lucide-react';

import { cn } from '@/lib/cn';
import { ProfileDropdownButton } from './profile-dropdown-button';

type RailKey = 'dashboard' | 'sessionConfig' | 'workspace' | 'tutoring' | 'quickfire';

type RailItem = {
  key: RailKey;
  label: string;
  to: '/dashboard' | '/sessionConfig' | '/workspace' | '/tutoring' | '/quickfire';
  icon: React.ElementType;
};

const RAIL_ITEMS: RailItem[] = [
  { key: 'dashboard', label: 'Dashboard', to: '/dashboard', icon: Home },
  { key: 'sessionConfig', label: 'Session Config', to: '/sessionConfig', icon: SlidersHorizontal },
  { key: 'workspace', label: 'Workspace', to: '/workspace', icon: FolderKanban },
  { key: 'tutoring', label: 'Ask and Solve', to: '/tutoring', icon: GraduationCap },
  { key: 'quickfire', label: 'Quickfire', to: '/quickfire', icon: Zap },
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
        'flex w-16 shrink-0 flex-col items-center py-6 bg-raised/80 backdrop-blur-xl',
        className,
      )}
      aria-label="Primary navigation"
    >
      <Link to="/dashboard" aria-label="Go to dashboard" title="Graspd">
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
        <ProfileDropdownButton
          size="md"
          className="h-11 w-11 rounded-xl bg-background text-primary ring-1 ring-border/80"
        />
      </div>
    </aside>
  );
}