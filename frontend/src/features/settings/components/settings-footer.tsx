/** SettingsFooter — branding line and legal/support links. */

import { Sparkles } from 'lucide-react';

const LINKS = ['Privacy Policy', 'Terms of Service', 'Support'] as const;

export function SettingsFooter() {
  return (
    <footer className="border-t border-border px-5 py-8 lg:px-10">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-5 sm:flex-row">
        <div className="flex items-center gap-2 opacity-50">
          <Sparkles size={14} />
          <span className="text-[10px] font-bold uppercase tracking-widest text-foreground">
            Graspd AI Learning Systems
          </span>
        </div>

        <nav
          aria-label="Footer links"
          className="flex flex-wrap justify-center gap-6 sm:justify-end"
        >
          {LINKS.map((link) => (
            <button
              key={link}
              type="button"
              className="text-[10px] font-bold uppercase tracking-widest text-muted transition-colors hover:text-primary"
            >
              {link}
            </button>
          ))}
        </nav>
      </div>
    </footer>
  );
}
