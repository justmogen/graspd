import { useEffect } from 'react';

import type { ReactNode } from 'react';

/* ────────────────────────────────────────────────────────────────────────── */
/*  Drawer                                                                   */
/*  Slide-in panel from the right edge. Used for settings, detail panels.    */
/* ────────────────────────────────────────────────────────────────────────── */

type DrawerSide = 'left' | 'right';

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  side?: DrawerSide;
  /** Width utility class. Defaults to `w-[400px]`. */
  width?: string;
  children: ReactNode;
  className?: string;
}

const slideFrom: Record<DrawerSide, { open: string; closed: string }> = {
  right: { open: 'translate-x-0', closed: 'translate-x-full' },
  left:  { open: 'translate-x-0', closed: '-translate-x-full' },
};

const anchor: Record<DrawerSide, string> = {
  right: 'right-0',
  left:  'left-0',
};

export default function Drawer({
  open,
  onClose,
  title,
  side = 'right',
  width = 'w-[400px]',
  children,
  className = '',
}: DrawerProps) {
  /* Close on Escape */
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open, onClose]);

  /* Trap scroll */
  useEffect(() => {
    if (open) document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  return (
    <>
      {/* Backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-text-slate-dark/20 backdrop-blur-sm transition-opacity duration-normal"
          onClick={onClose}
          aria-hidden
        />
      )}

      {/* Panel */}
      <aside
        className={[
          'fixed top-0 z-50 flex h-full flex-col bg-surface-white shadow-float transition-transform duration-normal ease-out',
          anchor[side],
          width,
          open ? slideFrom[side].open : slideFrom[side].closed,
          className,
        ].join(' ')}
        aria-hidden={!open}
      >
        {/* Header */}
        {title && (
          <div className="flex shrink-0 items-center justify-between border-b border-border-light px-6 py-4">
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

        {/* Body (scrollable) */}
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
      </aside>
    </>
  );
}
