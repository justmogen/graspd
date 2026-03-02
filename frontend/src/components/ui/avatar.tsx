import type { ImgHTMLAttributes } from 'react';

/* ────────────────────────────────────────────────────────────────────────── */
/*  Avatar                                                                   */
/*  Renders a user picture or initials fallback with an optional status dot. */
/* ────────────────────────────────────────────────────────────────────────── */

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type AvatarStatus = 'online' | 'offline' | 'busy' | 'away';

interface AvatarProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'size'> {
  /** Display name — used to derive initials when there is no `src`. */
  name: string;
  /** Image URL. When absent, initials are shown. */
  src?: string;
  size?: AvatarSize;
  /** Optional coloured dot indicating presence. */
  status?: AvatarStatus;
}

/* ── Size mappings ──────────────────────────────────────────── */

const sizeClasses: Record<AvatarSize, string> = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-20 w-20 text-xl',
};

const statusDotSize: Record<AvatarSize, string> = {
  xs: 'h-1.5 w-1.5',
  sm: 'h-2 w-2',
  md: 'h-2.5 w-2.5',
  lg: 'h-3 w-3',
  xl: 'h-3.5 w-3.5',
};

const statusColor: Record<AvatarStatus, string> = {
  online:  'bg-status-success',
  offline: 'bg-text-slate-faint',
  busy:    'bg-status-error',
  away:    'bg-status-warning',
};

/* ── Helpers ──────────────────────────────────────────────────── */

//extract first and last name initials 
function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/* ── Component ────────────────────────────────────────────────── */

export default function Avatar({
  name,
  src,
  size = 'md',
  status,
  className = '',
  ...imgProps
}: AvatarProps) {
  const initials = getInitials(name);

  return (
    <span className={['relative inline-flex shrink-0', className].join(' ')}>
      {src ? (
        <img
          src={src}
          alt={name}
          className={[
            'rounded-full object-cover ring-2 ring-white',
            sizeClasses[size],
          ].join(' ')}
          {...imgProps}
        />
      ) : (
        <span
          className={[
            'inline-flex items-center justify-center rounded-full bg-primary/10 font-bold text-primary ring-2 ring-white',
            sizeClasses[size],
          ].join(' ')}
          aria-label={name}
        >
          {initials}
        </span>
      )}

      {status && (
        <span
          className={[
            'absolute bottom-0 right-0 rounded-full ring-2 ring-white',
            statusDotSize[size],
            statusColor[status],
          ].join(' ')}
          aria-label={status}
        />
      )}
    </span>
  );
}
