/**
 * BlurOverlay
 *
 * Wraps children in a soft blur/dim when `active` is true.
 * Prevents interaction (pointer-events-none) while blurred.
 *
 * Usage:
 *   <BlurOverlay active={mode === 'deep-dive'}>
 *     <SomeControl />
 *   </BlurOverlay>
 *
 * Single source of truth for the "unavailable in this mode" visual treatment.
 * Used by TuningPanel and any future panel that needs selective disabling.
 */

import { cn } from '@/lib/cn';

interface BlurOverlayProps {
  active: boolean;
  children: React.ReactNode;
  className?: string;
}

export function BlurOverlay({ active, children, className }: BlurOverlayProps) {
  return (
    <div
      className={cn(
        'transition-all duration-300',
        active && 'opacity-25 blur-[2px] pointer-events-none select-none',
        className,
      )}
      aria-hidden={active || undefined}
    >
      {children}
    </div>
  );
}
