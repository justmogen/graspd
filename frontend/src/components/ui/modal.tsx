import { useEffect, useRef } from 'react';

import type { HTMLAttributes, ReactNode } from 'react';

/* ────────────────────────────────────────────────────────────────────────── */
/*  Modal                                                                    */
/*  Centred overlay dialog. Clicking the backdrop or pressing Escape closes. */
/* ────────────────────────────────────────────────────────────────────────── */

interface ModalProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  open: boolean;
  onClose: () => void;
  /** Optional heading rendered in a sticky header bar. */
  title?: ReactNode;
  children: ReactNode;
  /** Max-width utility class. Defaults to `max-w-lg`. */
  maxWidth?: string;
}

export default function Modal({
  open,
  onClose,
  title,
  children,
  maxWidth = 'max-w-lg',
  className = '',
  ...rest
}: ModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);

  /* Close on Escape */
  useEffect(() => {
    if (!open) return;

    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open, onClose]);

  /* Trap scroll while open */
  useEffect(() => {
    if (open) document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-text-slate-dark/30 backdrop-blur-sm transition-opacity duration-normal"
        onClick={onClose}
        aria-hidden
      />

      {/* Panel */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal
        className={[
          'relative z-10 w-full overflow-hidden rounded-2xl bg-surface-white shadow-float',
          'animate-in fade-in zoom-in-95 duration-normal',
          maxWidth,
          className,
        ].join(' ')}
        {...rest}
      >
        {title && (
          <div className="flex items-center justify-between border-b border-border-light px-6 py-4">
            <h2 className="text-base font-bold text-text-slate-dark">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-text-slate-muted transition-colors hover:bg-surface-sunken hover:text-text-slate-dark"
              aria-label="Close"
            >
              <span className="material-symbols-outlined text-xl">close</span>
            </button>
          </div>
        )}

        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}
