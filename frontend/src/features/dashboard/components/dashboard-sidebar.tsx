/**
 * DashboardSidebar
 *
 * Slim 64-px icon-only sidebar. Layout (top → bottom):
 *   - Logo mark (Sparkles with primary gradient)
 *   - Main nav links (Dashboard, Session Config, Tutoring, Quickfire)
 *   ↕ flex-1 spacer
 *   - Settings nav link (always at bottom — per design spec)
 *
 * The user avatar / profile link lives in DashboardTopBar (top-right).
 */

import { Sparkles } from 'lucide-react';
import { Link, useMatchRoute } from '@tanstack/react-router';

import { cn } from '@/lib/cn';

const NAV_ITEMS = [
  { icon: 'dashboard', label: 'Dashboard', to: '/dashboard' },
  { icon: 'book_2', label: 'Subjects', to: '/sessionConfig' },
  { icon: 'folder_open', label: 'Workspace', to: '/workspace' },
  { icon: 'school', label: 'Tutoring', to: '/tutoring' },
  { icon: 'bolt', label: 'Quickfire', to: '/quickfire' },
] as const;

const navLink = (isActive: boolean) =>
  cn(
    'flex h-10 w-10 items-center justify-center rounded-xl transition-all duration-200',
    isActive
      ? 'bg-primary text-white shadow-(--shadow-glow)'
      : 'text-muted hover:bg-raised hover:text-foreground',
  );

export function DashboardSidebar() {
  const matchRoute = useMatchRoute();

  return (
    <aside className="glass-panel-heavy hidden w-16 shrink-0 flex-col items-center rounded-3xl m-4 py-5 shadow-xl md:flex">
      {/* Logo */}
      <Link to="/dashboard" aria-label="Go to dashboard">
        <div className="gradient-primary flex h-10 w-10 items-center justify-center rounded-xl shadow-(--shadow-glow)">
          <Sparkles size={18} className="text-white" />
        </div>
      </Link>

      {/* Main nav */}
      <nav className="mt-8 flex flex-1 flex-col items-center gap-3 pt-1">
        {NAV_ITEMS.map(({ icon, label, to }) => (
          <Link key={to} to={to} title={label} className={navLink(!!matchRoute({ to }))}>
            <span className="material-symbols-outlined text-xl">{icon}</span>
          </Link>
        ))}
      </nav>

      {/* Bottom: Settings only */}
      <div className="flex flex-col items-center">
        <Link
          to="/settings"
          title="Settings"
          className={navLink(!!matchRoute({ to: '/settings' }))}
        >
          <span className="material-symbols-outlined text-xl">settings</span>
        </Link>
      </div>
    </aside>
  );
}
