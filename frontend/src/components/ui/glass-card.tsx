import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

/* ─── Types ────────────────────────────────────────────────────── */

interface GlassCardProps {
  children: ReactNode;
  /** Extra Tailwind classes — use this for sizing, padding, etc. */
  className?: string;
}

/* ─── Component ─────────────────────────────────────────────────── */

/**
 * Reusable glassmorphism card shell.
 * Owns all blur/border/shadow visuals — consumers only add sizing & padding.
 *
 * @example
 *   <GlassCard className="w-[440px] max-w-[calc(100vw-2rem)] p-10">
 *     …content…
 *   </GlassCard>
 */
export function GlassCard({ children, className }: GlassCardProps) {
  return (
    <div className={cn('glass-card', className)}>
      {children}
    </div>
  );
}
