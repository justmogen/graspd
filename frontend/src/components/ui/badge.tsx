import type { HTMLAttributes, ReactNode } from 'react';

/* ────────────────────────────────────────────────────────────────────────── */
/*  Badge                                                                    */
/*  Small coloured label for status, difficulty, rank, etc.                  */
/* ────────────────────────────────────────────────────────────────────────── */

export type BadgeVariant =
  | 'default'
  | 'primary'
  | 'success'
  | 'warning'
  | 'error'
  | 'info'
  | 'purple';

export type BadgeSize = 'sm' | 'md';

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: BadgeSize;
  /** Optional icon rendered before the label. */
  icon?: ReactNode;
  children: ReactNode;
}

const variantClasses: Record<BadgeVariant, string> = {
  default: 'bg-surface-sunken text-text-slate-muted',
  primary: 'bg-primary/10 text-primary',
  success: 'bg-status-success/10 text-status-success',
  warning: 'bg-status-warning/10 text-status-warning',
  error:   'bg-status-error/10 text-status-error',
  info:    'bg-status-info/10 text-status-info',
  purple:  'bg-accent-purple/10 text-accent-purple',
};

const sizeClasses: Record<BadgeSize, string> = {
  sm: 'px-2 py-0.5 text-[10px]',
  md: 'px-2.5 py-1 text-xs',
};

export default function Badge({
  variant = 'default',
  size = 'md',
  icon,
  children,
  className = '',
  ...rest
}: BadgeProps) {
  return (
    <span
      className={[
        'inline-flex items-center gap-1 rounded-full font-semibold leading-none',
        variantClasses[variant],
        sizeClasses[size],
        className,
      ].join(' ')}
      {...rest}
    >
      {icon}
      {children}
    </span>
  );
}
