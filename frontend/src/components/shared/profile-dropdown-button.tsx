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
        'fixed z-[9999] w-64',
        'rounded-[24px] border border-border/60 bg-surface/85 backdrop-blur-2xl',
        'shadow-[0_8px_30px_rgb(0,0,0,0.08)] ring-1 ring-border/20',
        'transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] origin-top-right',
        open
          ? 'pointer-events-auto scale-100 opacity-100 translate-y-0'
          : 'pointer-events-none scale-95 opacity-0 -translate-y-2',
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
      <div className="px-5 pb-3 pt-2">
        <p className="truncate text-[15px] font-semibold tracking-tight text-foreground">
          {fullName || '—'}
        </p>
        <p className="mt-0.5 truncate text-[13px] font-medium text-muted">
          {profile?.email ?? '—'}
        </p>
      </div>

      <div className="mx-4 h-px bg-border/40" />

      {/* Actions */}
      <div className="flex flex-col gap-1 p-3">
        <Link
          to="/profile"
          onClick={() => setOpen(false)}
          className={cn(
            'flex items-center gap-2.5 rounded-[16px] px-3.5 py-3 text-[14px] font-medium tracking-tight',
            'text-foreground transition-all duration-200 hover:bg-raised active:scale-[0.98]',
          )}
        >
          <span className="material-symbols-outlined text-[18px] text-muted">manage_accounts</span>
          My Profile
        </Link>
        <Link
          to="/settings"
          onClick={() => setOpen(false)}
          className={cn(
            'flex items-center gap-2.5 rounded-[16px] px-3.5 py-3 text-[14px] font-medium tracking-tight',
            'text-foreground transition-all duration-200 hover:bg-raised active:scale-[0.98]',
          )}
        >
          <span className="material-symbols-outlined text-[18px] text-muted">settings</span>
          Settings
        </Link>

        <div className="mx-2 my-1.5 h-px bg-border/40" />

        <button
          type="button"
          onClick={() => void signOut()}
          className={cn(
            'flex items-center gap-2.5 rounded-[16px] px-3.5 py-3 text-[14px] font-semibold tracking-tight',
            'text-error transition-colors hover:bg-error/10 hover:text-error',
          )}
        >
          <span className="material-symbols-outlined text-[18px]">logout</span>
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
            'bg-gradient-to-br from-primary/10 to-primary/20 text-primary',
            'ring-1 ring-border/80 shadow-sm',
            'transition-all duration-300 ease-out',
            'hover:shadow-md hover:ring-primary/50 hover:bg-gradient-to-br hover:from-primary/20 hover:to-primary/30 active:scale-95',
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
