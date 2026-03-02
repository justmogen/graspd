import type { HTMLAttributes } from 'react';

/* ────────────────────────────────────────────────────────────────────────── */
/*  Skeleton                                                                 */
/*  Animated loading placeholder.                                            */
/*                                                                           */
/*  Usage:                                                                   */
/*    <Skeleton className="h-6 w-40" />             // line                  */
/*    <Skeleton variant="circle" className="h-10" /> // avatar               */
/* ────────────────────────────────────────────────────────────────────────── */

export type SkeletonVariant = 'line' | 'circle' | 'rect';

interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  variant?: SkeletonVariant;
}

//define the variant classes
const variantClasses: Record<SkeletonVariant, string> = {
  line:   'h-4 w-full rounded-md',
  circle: 'aspect-square rounded-full',
  rect:   'w-full rounded-xl',
};

export default function Skeleton({
  variant = 'line',
  className = '',
  ...rest
}: SkeletonProps) {
  return (
    <div
      aria-hidden
      className={[
        'animate-pulse bg-surface-sunken',
        variantClasses[variant],
        className,
      ].join(' ')}
      {...rest}
    />
  );
}
