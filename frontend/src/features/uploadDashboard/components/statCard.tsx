import React from 'react';

// Maps semantic color names to Tailwind classes that align with the design system.
// 'primary' and 'blue' use design tokens; 'amber' and 'coral' use Tailwind utilities
// since the design system palette has no named Tailwind class for those hues.
const COLOR_MAP = {
  primary: 'text-primary bg-primary-muted',
  blue:    'text-accent-blue bg-accent-blue-muted',
  green:   'text-accent-green bg-accent-green-muted',
  amber:   'text-amber-500 bg-amber-500/10',
  coral:   'text-accent-coral bg-accent-coral-muted',
} as const;

export type StatCardColor = keyof typeof COLOR_MAP;

interface StatCardProps {
  title: string;
  value: string;
  /** Displayed in accent-green, e.g. "+12.5%" */
  trend?: string;
  /** Secondary label below the value, e.g. "3 Pending" */
  subValue?: string;
  /** Material Symbol icon name */
  icon: string;
  color: StatCardColor;
}

export function StatCard({ title, value, trend, subValue, icon, color }: StatCardProps) {
  return (
    <div className="bg-surface p-5 rounded-xl border border-border group hover:border-primary/50 transition-all shadow-soft">
      <div className="flex justify-between items-start mb-4">
        <div className={`p-2 rounded-lg ${COLOR_MAP[color]} group-hover:scale-110 transition-transform`}>
          <span className="material-symbols-outlined">{icon}</span>
        </div>
        {trend    && <span className="text-xs font-semibold text-accent-green">{trend}</span>}
        {subValue && <span className="text-xs font-medium text-muted">{subValue}</span>}
      </div>
      <p className="text-2xl font-bold text-foreground">{value}</p>
      <p className="text-xs text-muted mt-1 uppercase tracking-wider font-medium">{title}</p>
    </div>
  );
}