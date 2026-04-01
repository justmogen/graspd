export default function Footer() {
  return (
    <footer className="py-8 px-6" role="contentinfo">
      <div className="container-wide mx-auto">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-6 border-t border-border">
          <div className="flex items-center gap-2">
            <span className="text-xl font-bold text-foreground tracking-tight">Graspd</span>
          </div>
          <nav
            className="flex items-center gap-5 text-xs text-muted-foreground"
            aria-label="Footer navigation"
          >
            <a
              href="#features"
              className="hover:text-foreground transition-colors duration-200 focus-ring rounded"
              aria-label="Features"
            >
              Features
            </a>
            <a
              href="#roadmap"
              className="hover:text-foreground transition-colors duration-200 focus-ring rounded"
              aria-label="Roadmap"
            >
              Roadmap
            </a>
            <button
              type="button"
              className="hover:text-foreground transition-colors duration-200 focus-ring rounded bg-transparent border-none p-0 m-0 cursor-pointer"
              aria-label="Privacy"
            >
              Privacy
            </button>
            <button
              type="button"
              className="hover:text-foreground transition-colors duration-200 focus-ring rounded bg-transparent border-none p-0 m-0 cursor-pointer"
              aria-label="Terms"
            >
              Terms
            </button>
          </nav>
          <div className="flex items-center gap-4">
            <span className="text-[11px] text-muted-foreground">
              © {new Date().getFullYear()} Graspd
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
