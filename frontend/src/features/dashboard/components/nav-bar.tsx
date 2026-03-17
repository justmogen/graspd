import { Link, useMatchRoute } from '@tanstack/react-router';
import { useState, useEffect } from 'react';
import { Menu, X } from 'lucide-react';

import { cn } from '@/lib/cn';
import { useUserStore } from '@/stores/user-store';
import { ProfileDropdownButton } from './profile-dropdown-button';

const NAV_ITEMS: Array<{ icon: string; label: string; to: string }> = [
  { icon: 'home',           label: 'Home',      to: '/dashboard' },
  { icon: 'school',         label: 'Tutor',     to: '/tutoring'  },
  { icon: 'bolt',           label: 'Quickfire', to: '/quickfire' },
  { icon: 'calendar_month', label: 'Plan',      to: '/plan'      },
];

export function NavBar() {
  const matchRoute = useMatchRoute();
  const firstName = useUserStore((s) => s.firstName);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleResize = () => { if (window.innerWidth >= 768) setMobileMenuOpen(false); };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <>
      {/* Spacer keeps content from hiding under fixed nav */}
      <div className="h-20 w-full shrink-0" />

      <div className="fixed top-0 left-0 right-0 z-50 flex h-20 items-center justify-between px-6">
        {/* Logo */}
        <Link to="/dashboard" aria-label="Home" className="group flex items-center gap-3 transition-transform active:scale-95">
          <div className="flex h-10 w-10 items-center justify-center rounded-[14px] border border-primary/20 bg-gradient-to-br from-primary/30 to-primary/10 shadow-inner transition-shadow group-hover:shadow-primary/30">
            <span className="text-xl font-black text-primary tracking-tighter">G</span>
          </div>
          <span className="font-display text-2xl font-black tracking-tight text-foreground">Graspd</span>
        </Link>

        {/* Desktop nav pill */}
        <nav className="hidden md:flex items-center gap-1 rounded-[24px] border border-border bg-raised p-1.5 shadow-inner">
          {NAV_ITEMS.map((item) => {
            const isActive = !!matchRoute({ to: item.to as never });
            return (
              <Link
                key={item.to}
                to={item.to as never}
                className={cn(
                  'group relative flex items-center gap-2.5 overflow-hidden rounded-[20px] px-5 py-2.5 text-sm font-bold transition-all duration-300',
                  isActive
                    ? 'border border-border bg-surface text-primary shadow-sm'
                    : 'border border-transparent text-muted hover:bg-surface hover:text-foreground',
                )}
              >
                {isActive && <span aria-hidden className="absolute inset-0 rounded-[20px] bg-primary/10 opacity-40 blur-md" />}
                <div className={cn(
                  'relative flex h-6 w-6 items-center justify-center transition-transform duration-300',
                  isActive ? 'scale-110' : 'opacity-70 group-hover:opacity-100',
                )}>
                  <span className="material-symbols-outlined text-[20px]" aria-hidden>{item.icon}</span>
                </div>
                <span className="relative z-10 tracking-tight">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right — settings + profile */}
        <div className="flex items-center gap-3">
          <Link
            to="/settings"
            title="Settings"
            className="group hidden h-11 w-11 items-center justify-center rounded-full border border-transparent bg-transparent transition-all duration-300 hover:border-border hover:bg-surface hover:shadow-sm md:flex"
          >
            <span className="material-symbols-outlined text-[22px] text-muted opacity-60 transition-all duration-300 group-hover:opacity-100 group-hover:rotate-45" aria-hidden>settings</span>
          </Link>

          <div className="hidden items-center pl-2 md:flex">
            <ProfileDropdownButton size="md" className="h-10 w-10 text-base" />
          </div>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden flex h-12 w-12 items-center justify-center rounded-[16px] border border-border bg-surface text-foreground shadow-sm transition-all active:scale-95 focus:outline-none focus:ring-2 focus:ring-primary/30"
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile drawer overlay */}
      { }
      <div
        role="button"
        tabIndex={0}
        className={cn(
          'fixed inset-0 z-40 bg-background/80 backdrop-blur-md transition-opacity duration-300 md:hidden',
          mobileMenuOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0',
        )}
        onClick={() => setMobileMenuOpen(false)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            setMobileMenuOpen(false);
          }
        }}
      >
        {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions */}
        <nav
          className={cn(
            'absolute left-4 right-4 top-24 flex flex-col gap-3 rounded-[32px] border border-border bg-background p-4 shadow-2xl transition-all duration-300',
            mobileMenuOpen ? 'translate-y-0 opacity-100' : '-translate-y-6 opacity-0',
          )}
          onClick={(e) => {
            e.stopPropagation();
          }}
          role="navigation"
        >
          {/* Nav links */}
          <div className="flex flex-col gap-1.5">
            {NAV_ITEMS.map((item) => {
              const isActive = !!matchRoute({ to: item.to as never });
              return (
                <Link
                  key={item.to}
                  to={item.to as never}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    'flex items-center gap-4 rounded-[20px] p-4 text-lg font-bold transition-all active:scale-[0.98]',
                    isActive
                      ? 'border border-border bg-surface text-primary shadow-sm'
                      : 'border border-transparent text-muted hover:bg-raised hover:text-foreground',
                  )}
                >
                  <div className={cn('flex h-12 w-12 items-center justify-center rounded-[14px]', isActive ? 'bg-primary/10' : 'bg-raised')}>
                    <span className={cn('material-symbols-outlined text-[24px]', !isActive && 'opacity-60')} aria-hidden>{item.icon}</span>
                  </div>
                  {item.label}
                </Link>
              );
            })}
          </div>

          <div className="h-px bg-border" />

          {/* Settings + Account */}
          <div className="flex flex-col gap-1.5">
            <Link
              to="/settings"
              onClick={() => setMobileMenuOpen(false)}
              className="group flex items-center gap-4 rounded-[20px] border border-transparent p-4 text-lg font-bold text-muted transition-all active:scale-[0.98] hover:bg-raised hover:text-foreground"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-[14px] bg-raised">
                <span className="material-symbols-outlined text-[22px] text-muted opacity-60 transition-all duration-300 group-hover:opacity-100 group-hover:rotate-45" aria-hidden>settings</span>
              </div>
              Settings
            </Link>

            <div className="flex items-center justify-between rounded-[20px] border border-border bg-raised p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/20 text-base font-bold text-primary">
                  {(firstName?.[0] ?? '?').toUpperCase()}
                </div>
                <span className="font-bold text-foreground">My Account</span>
              </div>
              <ProfileDropdownButton size="md" />
            </div>
          </div>
        </nav>
      </div>
    </>
  );
}
