import { cn } from '@/lib/cn';

interface SkeletonProps {
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Base skeleton block — composable pulse placeholder.
 * Use to build inline skeleton layouts, e.g.:
 *   <Skeleton className="h-4 w-32 rounded-lg" />
 */
export function Skeleton({ className, style }: SkeletonProps) {
  return (
    <div
      aria-hidden
      style={style}
      className={cn('animate-pulse rounded-md bg-raised', className)}
    />
  );
}
