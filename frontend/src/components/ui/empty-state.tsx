import { cn } from '@/lib/cn';

interface EmptyStateProps {
  icon?: string;
  title: string;
  description?: string;
  className?: string;
  children?: React.ReactNode;
}

/**
 * Consistent empty-state block for zero-data views.
 *
 * @param icon    Material Symbols icon name (optional)
 * @param title   Primary message (required)
 * @param description  Secondary hint (optional)
 * @param children  Optional CTA button or link
 */
export function EmptyState({ icon, title, description, className, children }: EmptyStateProps) {
  return (
    <div
      className={cn('flex flex-col items-center justify-center gap-3 py-12 text-center', className)}
    >
      {icon && (
        <span className="material-symbols-outlined text-[40px] text-muted opacity-50" aria-hidden>
          {icon}
        </span>
      )}
      <p className="text-sm font-semibold text-foreground">{title}</p>
      {description && <p className="max-w-xs text-xs text-muted">{description}</p>}
      {children}
    </div>
  );
}
