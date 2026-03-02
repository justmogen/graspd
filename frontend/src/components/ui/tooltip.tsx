import { useState } from 'react';

import type { HTMLAttributes, ReactNode } from 'react';

/* ────────────────────────────────────────────────────────────────────────── */
/*  Tooltip                                                                  */
/*  Small hover/focus label. Pure CSS positioning — no portal needed.        */
/* ────────────────────────────────────────────────────────────────────────── */

type TooltipSide = 'top' | 'bottom' | 'left' | 'right';

interface TooltipProps {
  content: ReactNode;
  side?: TooltipSide;
  children: ReactNode;
  className?: string;
}

const sideClasses: Record<TooltipSide, string> = {
  top:    'bottom-full left-1/2 -translate-x-1/2 mb-2',
  bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
  left:   'right-full top-1/2 -translate-y-1/2 mr-2',
  right:  'left-full top-1/2 -translate-y-1/2 ml-2',
};

export default function Tooltip({
  content,
  side = 'top',
  children,
  className = '',
}: TooltipProps) {
  const [visible, setVisible] = useState(false);

  return (
    <span
      className={['relative inline-flex', className].join(' ')}
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
    >
      {children}

      {visible && (
        <span
          role="tooltip"
          className={[
            'pointer-events-none absolute z-50 whitespace-nowrap rounded-lg bg-text-slate-dark px-2.5 py-1.5 text-xs font-medium text-white shadow-float',
            'animate-in fade-in zoom-in-95 duration-fast',
            sideClasses[side],
          ].join(' ')}
        >
          {content}
        </span>
      )}
    </span>
  );
}
