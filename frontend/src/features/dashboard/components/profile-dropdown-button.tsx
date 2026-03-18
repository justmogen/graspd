/**
 * ProfileDropdownButton
 *
 * Avatar button that opens a compact dropdown near the top-right corner.
 * Shows name, email, a "Manage Account" link, and a "Sign Out" button.
 * Closes on outside click, Escape key, or the close icon inside the panel.
 */

import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link } from '@tanstack/react-router';

import { cn } from '@/lib/cn';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { useProfile } from '@/features/profile/hooks/useProfile';

interface ProfileDropdownButtonProps {
  /** Controls the avatar button size. */
  size?: 'sm' | 'md';
  customTrigger?: React.ReactNode;
  className?: string;
}

export function ProfileDropdownButton({
  size = 'md',
  customTrigger,
  className,
}: ProfileDropdownButtonProps) {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLElement | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const { data: profile } = useProfile();
  const signOut = useAuthStore((s) => s.signOut);

  const initials = profile ? (profile.firstName?.[0] ?? '?').toUpperCase() : '…';

  const fullName = [profile?.firstName, profile?.lastName].filter(Boolean).join(' ');

  const openMenu = () => {
    if (btnRef.current && panelRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      panelRef.current.style.top = `${rect.bottom + 8}px`;
      panelRef.current.style.right = `${window.innerWidth - rect.right}px`;
    }
    setOpen(true);
  };

  // Close on click outside
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      const target = e.target as Node;
      const outsideBtn = btnRef.current && !btnRef.current.contains(target);
      const outsidePanel = panelRef.current && !panelRef.current.contains(target);
      if (outsideBtn && outsidePanel) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open]);

  const btnSize = size === 'sm' ? 'h-8 w-8 text-xs' : 'h-9 w-9 text-sm';

  const panel = (
    <div
      ref={panelRef}
      className={cn(
        'fixed z-9999 w-64',
        'rounded-2xl border border-border bg-surface shadow-xl',
        'transition-all duration-150 origin-top-right',
        open
          ? 'pointer-events-auto scale-100 opacity-100'
          : 'pointer-events-none scale-95 opacity-0',
      )}
    >
      {/* Close icon at the top */}
      <div className="flex justify-end px-4 pt-3">
        <button
          type="button"
          aria-label="Close profile menu"
          onClick={() => setOpen(false)}
          className="flex h-7 w-7 items-center justify-center rounded-lg text-muted transition-colors hover:bg-raised hover:text-foreground"
        >
          <span className="material-symbols-outlined text-base">close</span>
        </button>
      </div>

      {/* User info */}
      <div className="px-4 pb-4 pt-1">
        <p className="truncate text-sm font-bold text-foreground">{fullName || '—'}</p>
        <p className="mt-0.5 truncate text-xs text-muted">{profile?.email ?? '—'}</p>
      </div>

      <div className="mx-4 h-px bg-border" />

      {/* Actions */}
      <div className="flex flex-col gap-1 p-3">
        <Link
          to="/profile"
          onClick={() => setOpen(false)}
          className={cn(
            'flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium',
            'text-foreground transition-colors hover:bg-raised',
          )}
        >
          <span className="material-symbols-outlined text-base">manage_accounts</span>
          Manage Account
        </Link>
        <button
          type="button"
          onClick={() => void signOut()}
          className={cn(
            'flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold',
            'text-accent-coral transition-colors hover:bg-accent-coral-muted',
          )}
        >
          <span className="material-symbols-outlined text-base">logout</span>
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Avatar button */}
      {customTrigger ? (
        <div
          role="button"
          tabIndex={0}
          aria-label="Open profile menu"
          aria-expanded={open}
          aria-haspopup="true"
          onClick={openMenu}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openMenu();
            }
          }}
          ref={btnRef as React.Ref<HTMLDivElement>}
          className={cn('cursor-pointer', className)}
        >
          {customTrigger}
        </div>
      ) : (
        <button
          ref={btnRef as React.Ref<HTMLButtonElement>}
          type="button"
          aria-label="Open profile menu"
          aria-expanded={open}
          aria-haspopup="true"
          onClick={openMenu}
          className={cn(
            'flex items-center justify-center rounded-full font-bold backdrop-blur-sm',
            'bg-primary/20 text-primary ring-2 ring-primary/30',
            'transition-all hover:bg-primary/30 hover:ring-primary/50 active:scale-95',
            btnSize,
            className,
          )}
        >
          {initials}
        </button>
      )}

      {/* Portal renders the panel into document.body, escaping all stacking contexts */}
      {createPortal(panel, document.body)}
    </>
  );
}
