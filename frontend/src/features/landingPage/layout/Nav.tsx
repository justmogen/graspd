import { motion, AnimatePresence } from 'framer-motion';
import { useState, useEffect } from 'react';
import { NAV_LINKS } from '../shared/constants';
import { ease } from '../shared/animations';

function GraspdLogo() {
  return <span className="text-foreground font-bold text-2xl tracking-tight">Graspd</span>;
}

export default function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <>
      {/* Floating Logo (far left) */}
      <motion.a
        href="/"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.2, ease }}
        className="fixed top-4 left-4 z-50 flex items-center gap-2 focus-ring rounded-full"
      >
        <GraspdLogo />
      </motion.a>

      {/* Floating CTA (far right) */}
      <motion.a
        href="/auth/sign-up"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.2, ease }}
        className="fixed top-4 right-4 z-50 hidden md:inline-flex px-4 py-1.5 text-[15px] font-semibold bg-foreground text-background rounded-full hover:opacity-90 active:scale-[0.97] transition-all duration-200 focus-ring"
      >
        Get Started
      </motion.a>

      {/* Centered Nav */}
      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.2, ease }}
        className="fixed top-4 left-1/2 -translate-x-1/2 z-40"
      >
        <nav
          className={`flex items-center gap-1 px-2 py-1.5 rounded-full transition-all duration-500 ${
            scrolled
              ? 'bg-[hsl(var(--raised)/0.85)] backdrop-blur-xl shadow-raised border border-border/60'
              : 'bg-[hsl(var(--raised)/0.6)] backdrop-blur-md border border-border/30'
          }`}
          aria-label="Main navigation"
        >
          <div className="hidden md:flex items-center gap-0.5">
            {NAV_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="px-3 py-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground hover:bg-faint rounded-full transition-all duration-200 focus-ring"
              >
                {link.label}
              </a>
            ))}
          </div>

          <div className="flex items-center gap-1 md:hidden">
            <a
              href="/auth/sign-up"
              className="px-4 py-1.5 text-[15px] font-semibold bg-foreground text-background rounded-full hover:opacity-90 active:scale-[0.97] transition-all duration-200 focus-ring"
            >
              Get Started
            </a>
          </div>

          <button
            onClick={() => setMenuOpen(!menuOpen)}
            aria-expanded={menuOpen}
            aria-label="Toggle menu"
            className="md:hidden p-2 rounded-full text-muted-foreground hover:text-foreground focus-ring"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              {menuOpen ? (
                <path
                  d="M4 4L12 12M12 4L4 12"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              ) : (
                <path
                  d="M2 5H14M2 8H14M2 11H14"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              )}
            </svg>
          </button>
        </nav>

        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.95 }}
              transition={{ duration: 0.2, ease }}
              className="mt-2 mx-auto w-56 bg-[hsl(var(--raised)/0.95)] backdrop-blur-xl rounded-2xl border border-border/60 shadow-raised p-2 md:hidden"
            >
              {NAV_LINKS.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className="block px-4 py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-faint rounded-xl transition-colors"
                >
                  {link.label}
                </a>
              ))}
              <div className="border-t border-border/60 mt-1 pt-1">
                <a
                  href="/auth/sign-in"
                  className="block px-4 py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground rounded-xl transition-colors"
                >
                  Sign in
                </a>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.header>
    </>
  );
}
