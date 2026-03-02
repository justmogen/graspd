import type { ReactNode } from 'react';

/* ────────────────────────────────────────────────────────────────────────── */
/*  EmptyState                                                               */
/*  Placeholder shown when a list or content area has no data.               */
/* ────────────────────────────────────────────────────────────────────────── */

interface EmptyStateProps {
  /** Material Symbols icon name. */
  icon?: string;
  title: string;
  description?: string;
  /** Optional call-to-action button rendered below the description. */
  action?: ReactNode;
  className?: string;
}

export default function EmptyState({
  icon = 'inbox',
  title,
  description,
  action,
  className = '',
}: EmptyStateProps) {
  return (
    <div className={['flex flex-col items-center justify-center py-16 text-center', className].join(' ')}>
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-surface-sunken">
        <span className="material-symbols-outlined text-3xl text-text-slate-faint">{icon}</span>
      </div>

      <h3 className="text-base font-bold text-text-slate-dark">{title}</h3>

      {description && (
        <p className="mt-1 max-w-xs text-sm text-text-slate-muted">{description}</p>
      )}

      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
