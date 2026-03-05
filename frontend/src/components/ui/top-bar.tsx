/**
 * Reusable top navigation bar used across all pages.
 * Shows branding + optional right-side content passed as children.
 *
 * Usage:
 *   <TopBar>
 *     <StreakBadge streak={12} />
 *     <XpBar xp={750} max={1000} />
 *   </TopBar>
 *
 * If no children are passed, only the logo is shown.
 */

import { Sparkles } from 'lucide-react';

import { cn } from '@/lib/cn';

interface TopBarProps {
  children?: React.ReactNode;
  className?: string;
}

export function TopBar({ children, className }: TopBarProps) {
  return (
    <header
      className={cn(
        'glass-panel-heavy relative z-10 flex items-center justify-between border-b border-border px-6 py-3.5',
        className,
      )}
    >
      {/* ── Logo ──────────────────────────────────────────── */}
      <div className="flex items-center gap-3">
        <Sparkles size={24} className="text-primary" />
        <h1 className="gradient-text text-xl font-bold tracking-tight">Graspd</h1>
      </div>

      {/* ── Right section (optional) ──────────────────────── */}
      {children && <div className="flex items-center gap-4">{children}</div>}
    </header>
  );
}
