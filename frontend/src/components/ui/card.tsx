import type { HTMLAttributes, ReactNode } from 'react';

/* ────────────────────────────────────────────────────────────────────────── */
/*  Card                                                                     */
/*  Standardised container with three visual variants.                       */
/*  Replaces the ad-hoc `card-solid` CSS class used in dashboard.            */
/* ────────────────────────────────────────────────────────────────────────── */

export type CardVariant = 'flat' | 'raised' | 'glass';

//define props for the card element
interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** Visual style — defaults to `flat` (no elevation). */
  variant?: CardVariant;
  /** Optional padding override. Defaults to `p-6`. */
  padding?: string;
  children: ReactNode;
}

//defines a reusable class string base
const base = 'rounded-2xl transition-shadow duration-normal';

const variants: Record<CardVariant, string> = {
  flat:   'border border-border-light bg-surface-white',
  raised: 'border border-border-light bg-surface-raised shadow-soft',
  glass:  'border border-white/50 bg-surface-glass shadow-card backdrop-blur-sm',
};

//render the card based on the cardprops
export default function Card({
  variant = 'flat',
  padding = 'p-6',
  children,
  className = '',
  ...rest
}: CardProps) {
  return (
    <div className={[base, variants[variant], padding, className].join(' ')} {...rest}>
      {children}
    </div>
  );
}
