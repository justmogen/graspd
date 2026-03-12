/**
 * Reusable top navigation bar.
 *
 * Three-slot layout: Logo (left) · Center content · Profile avatar (right).
 * Center and right slots are configurable — pass JSX via props.
 *
 * @example
 *   <TopBar center={<SessionBadge />} />
 */

import { Sparkles } from 'lucide-react';
import { Link } from '@tanstack/react-router';

import { cn } from '@/lib/cn';

export interface TopBarProps {
  /** Content rendered in the center slot (e.g. session badge) */
  center?: React.ReactNode;
  /** Override the entire right slot (defaults to profile avatar trigger) */
  right?: React.ReactNode;
  /** Extra classes on the root <header> */
  className?: string;
}

export function TopBar({ center, right, className }: TopBarProps) {
  return (
    <header
      className={cn(
        'glass-panel-heavy relative z-30 flex items-center border-b border-border px-5 py-3',
        className,
      )}
    >
      {/* ── Left: Logo ── */}
      <Link to="/dashboard" className="flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary shadow-glow">
          <Sparkles size={16} className="text-inverse" />
        </div>
        <h1 className="gradient-text text-lg font-extrabold tracking-tight">Graspd</h1>
      </Link>

      {/* ── Center: configurable ── */}
      <div className="flex flex-1 items-center justify-center">{center}</div>

      {/* ── Right: profile / custom ── */}
      <div className="flex items-center gap-3">{right}</div>
    </header>
  );
}
