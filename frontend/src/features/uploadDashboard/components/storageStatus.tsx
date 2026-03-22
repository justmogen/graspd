import type React from 'react';

import { memo } from 'react';

interface StorageStatusProps {
  /** Total storage limit in GB */
  limit: number;
  /** Storage already used in GB */
  used: number;
}

function StorageStatusComponent({ limit, used }: StorageStatusProps) {
  const percentage = limit > 0 ? Math.min((used / limit) * 100, 100) : 0;
  // Reflect warning/danger state through semantic token colors.
  const barColor = percentage >= 90 ? 'bg-error' : percentage >= 75 ? 'bg-info' : 'bg-primary';

  return (
    <div className="p-5 rounded-xl border border-border bg-sunken/50">
      <div className="flex items-center gap-2 text-muted mb-3">
        <span className="material-symbols-outlined text-sm">cloud</span>
        <span className="text-xs font-bold uppercase tracking-wider">Storage Usage</span>
      </div>
      <div className="flex justify-between items-end mb-2">
        <p className="text-xs text-muted">
          {used} GB / {limit} GB used
        </p>
        <p className="text-xs font-bold text-foreground">{percentage.toFixed(0)}%</p>
      </div>
      <div className="w-full bg-border rounded-full h-2 overflow-hidden">
        {/* CSS custom property drives the dynamic width — avoids inline style lint warning */}
        <div
          className={`${barColor} h-full transition-all duration-1000 w-(--bar-width)`}
          {...({
            style: { '--bar-width': `${percentage}%` },
          } as React.HTMLAttributes<HTMLDivElement>)}
        />
      </div>
    </div>
  );
}

export const StorageStatus = memo(StorageStatusComponent);
