/**
 * DesignSystemShowcase
 *
 * A comprehensive, interactive reference page that visualizes every token
 * in the Graspd design system. Use this during development to pick the
 * right color, radius, shadow, or glassmorphic treatment.
 *
 * Import and render at any route (e.g. /design-system) to browse:
 *   1. Color palette — surfaces, brand, accents, status
 *   2. Typography scale
 *   3. Accent usage guide
 *   4. Glassmorphism & elevation showcase
 *   5. Radius & shadow tokens
 *   6. Spacing preview
 *   7. Animation / keyframe demos
 *   8. Mesh gradient background preview
 */

/* ─── Tiny helpers ───────────────────────────────────────────── */

/** Clickable swatch that copies the value on click */
function Swatch({
  color,
  label,
  token,
  wide = false,
}: {
  color: string;
  label: string;
  token: string;
  wide?: boolean;
}) {
  const copy = () => {
    void navigator.clipboard.writeText(token);
  };

  return (
    <button
      type="button"
      onClick={copy}
      className={`group flex flex-col gap-2 text-left ${wide ? 'col-span-2' : ''}`}
      title={`Click to copy: ${token}`}
    >
      <div
        className="h-16 w-full rounded-xl border border-border transition-transform group-hover:scale-[1.03] group-active:scale-[0.98]"
        style={{ background: color }}
      />
      <div className="flex justify-between items-center px-0.5">
        <span className="text-xs font-medium text-foreground">{label}</span>
        <span className="text-[10px] font-mono text-faint">{token}</span>
      </div>
    </button>
  );
}

function SectionHeader({
  icon,
  title,
  description,
}: {
  icon: string;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-3 mb-6">
      <div className="mt-0.5 size-9 shrink-0 rounded-lg bg-primary-muted flex items-center justify-center">
        <span className="material-symbols-outlined text-primary text-[20px]">{icon}</span>
      </div>
      <div>
        <h3 className="text-lg font-bold text-foreground">{title}</h3>
        <p className="text-sm text-muted mt-0.5">{description}</p>
      </div>
    </div>
  );
}

function TokenRow({ token, value, desc }: { token: string; value: string; desc: string }) {
  return (
    <div className="flex items-center gap-4 py-2 border-b border-border last:border-0">
      <code className="text-xs font-mono text-accent-blue w-44 shrink-0">{token}</code>
      <span className="text-xs font-mono text-faint w-32 shrink-0">{value}</span>
      <span className="text-xs text-muted">{desc}</span>
    </div>
  );
}

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-surface rounded-2xl border border-border p-6 md:p-8 ${className}`}>
      {children}
    </div>
  );
}

/* ─── Main Component ─────────────────────────────────────────── */

export default function DesignSystemShowcase() {
  return (
    <div className="min-h-screen bg-background text-foreground font-sans antialiased">
      {/* ── Header ─────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-background/80 border-b border-border">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-lg gradient-primary flex items-center justify-center shadow-glow">
              <span className="material-symbols-outlined text-white text-[20px]">auto_awesome</span>
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight">Graspd</h1>
              <p className="text-[10px] font-mono text-muted uppercase tracking-wider">
                Design System v2.0
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted bg-surface px-3 py-1.5 rounded-full border border-border">
            <span className="relative flex h-1.5 w-1.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent-green opacity-75" />
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-accent-green" />
            </span>
            <span>Light Mode · Sleek</span>
          </div>
        </div>
      </header>

      {/* ── Content ────────────────────────────────────────── */}
      <main className="max-w-7xl mx-auto px-6 py-10 flex flex-col gap-8">
        {/* ════════════════════════════════════════════════════
            1. COLOR PALETTE
        ════════════════════════════════════════════════════ */}
        <Card>
          <SectionHeader
            icon="palette"
            title="Color Palette"
            description="Every color token in the system. Click any swatch to copy the CSS variable name."
          />

          {/* Surfaces */}
          <p className="text-xs font-mono text-faint uppercase tracking-wider mb-3">
            Surface Layers
          </p>
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-7 gap-4 mb-8">
            <Swatch color="#f5f4ff" label="Background" token="bg-background" />
            <Swatch color="#ffffff" label="Surface" token="bg-surface" />
            <Swatch color="#f0eeff" label="Raised" token="bg-raised" />
            <Swatch color="#ede8ff" label="Sunken" token="bg-sunken" />
            <Swatch color="rgba(20,18,60,0.45)" label="Overlay" token="bg-overlay" />
            <Swatch color="rgba(255,255,255,0.70)" label="Glass" token="bg-glass" />
            <Swatch color="rgba(255,255,255,0.88)" label="Glass Heavy" token="bg-glass-heavy" />
          </div>

          {/* Brand + Accent */}
          <p className="text-xs font-mono text-faint uppercase tracking-wider mb-3">
            Brand &amp; Accents
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4 mb-8">
            <Swatch color="#6467f2" label="Primary" token="bg-primary" />
            <Swatch color="#5053cc" label="Primary Hover" token="bg-primary-hover" />
            <Swatch color="rgba(100,103,242,0.15)" label="Primary Muted" token="bg-primary-muted" />
            <Swatch color="#38BDF8" label="Accent Blue" token="bg-accent-blue" />
            <Swatch color="#FF8787" label="Accent Coral" token="bg-accent-coral" />
            <Swatch color="#22C55E" label="Accent Green" token="bg-accent-green" />
          </div>

          {/* Accent muted */}
          <p className="text-xs font-mono text-faint uppercase tracking-wider mb-3">
            Accent Muted (Badge / Chip Backgrounds)
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4 mb-8">
            <Swatch color="rgba(56,189,248,0.12)" label="Blue Muted" token="bg-accent-blue-muted" />
            <Swatch
              color="rgba(255,135,135,0.12)"
              label="Coral Muted"
              token="bg-accent-coral-muted"
            />
            <Swatch
              color="rgba(34,197,94,0.12)"
              label="Green Muted"
              token="bg-accent-green-muted"
            />
            <Swatch color="rgba(245,158,11,0.12)" label="Warning Muted" token="bg-warning-muted" />
            <Swatch color="rgba(239,68,68,0.12)" label="Error Muted" token="bg-error-muted" />
          </div>

          {/* Status */}
          <p className="text-xs font-mono text-faint uppercase tracking-wider mb-3">
            Status / Semantic
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
            <Swatch color="#38BDF8" label="Info" token="text-info" />
            <Swatch color="#22C55E" label="Success" token="text-success" />
            <Swatch color="#F59E0B" label="Warning" token="text-warning" />
            <Swatch color="#EF4444" label="Error" token="text-error" />
          </div>

          {/* Text + Border */}
          <p className="text-xs font-mono text-faint uppercase tracking-wider mb-3">
            Text &amp; Border
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
            <Swatch color="#13122b" label="Foreground" token="text-foreground" />
            <Swatch color="#6e6d8f" label="Muted" token="text-muted" />
            <Swatch color="#9d9cb8" label="Faint" token="text-faint" />
            <Swatch color="#e2dff5" label="Border" token="border-border" />
            <Swatch color="#c8c4e8" label="Border Hover" token="border-border-hover" />
            <Swatch color="#6467f2" label="Border Focus" token="border-border-focus" />
          </div>
        </Card>

        {/* ════════════════════════════════════════════════════
            2. ACCENT USAGE GUIDE
        ════════════════════════════════════════════════════ */}
        <Card>
          <SectionHeader
            icon="info"
            title="Accent Usage Guide"
            description="When to use each accent color. Consistent usage keeps the UI coherent."
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Blue */}
            <div className="rounded-xl border border-border p-5 bg-sunken">
              <div className="flex items-center gap-2 mb-3">
                <div className="size-3 rounded-full bg-accent-blue" />
                <span className="text-sm font-bold text-accent-blue">Accent Blue · #38BDF8</span>
              </div>
              <ul className="text-xs text-muted space-y-1.5 list-disc list-inside">
                <li>Progress bars &amp; completion indicators</li>
                <li>&ldquo;Mastered&rdquo; topic status</li>
                <li>AI pulse / thinking animation</li>
                <li>Info banners &amp; tooltips</li>
                <li>Links &amp; interactive highlights</li>
                <li>Voice UI — listening state</li>
              </ul>
              <div className="mt-4 flex gap-2">
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-accent-blue-muted text-accent-blue font-medium">
                  bg-accent-blue-muted
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-accent-blue text-inverse font-medium">
                  bg-accent-blue
                </span>
              </div>
            </div>

            {/* Coral */}
            <div className="rounded-xl border border-border p-5 bg-sunken">
              <div className="flex items-center gap-2 mb-3">
                <div className="size-3 rounded-full bg-accent-coral" />
                <span className="text-sm font-bold text-accent-coral">Accent Coral · #FF8787</span>
              </div>
              <ul className="text-xs text-muted space-y-1.5 list-disc list-inside">
                <li>Streak counters &amp; fire icons</li>
                <li>&ldquo;Review Now&rdquo; urgent actions</li>
                <li>Destructive secondary buttons</li>
                <li>Alert / error states (alternative)</li>
                <li>Notification badges</li>
                <li>Overdue task markers</li>
              </ul>
              <div className="mt-4 flex gap-2">
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-accent-coral-muted text-accent-coral font-medium">
                  bg-accent-coral-muted
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-accent-coral text-inverse font-medium">
                  bg-accent-coral
                </span>
              </div>
            </div>

            {/* Green */}
            <div className="rounded-xl border border-border p-5 bg-sunken">
              <div className="flex items-center gap-2 mb-3">
                <div className="size-3 rounded-full bg-accent-green" />
                <span className="text-sm font-bold text-accent-green">Accent Green · #22C55E</span>
              </div>
              <ul className="text-xs text-muted space-y-1.5 list-disc list-inside">
                <li>Completed / passed status</li>
                <li>Online / active indicators</li>
                <li>Success toasts &amp; banners</li>
                <li>Correct answer feedback</li>
                <li>Progress milestones</li>
                <li>System health &amp; uptime</li>
              </ul>
              <div className="mt-4 flex gap-2">
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-accent-green-muted text-accent-green font-medium">
                  bg-accent-green-muted
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-accent-green text-inverse font-medium">
                  bg-accent-green
                </span>
              </div>
            </div>
          </div>

          {/* Status semantic */}
          <div className="mt-6 grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="flex items-center gap-3 rounded-lg border border-border bg-sunken p-3">
              <div className="size-8 rounded-md bg-accent-blue-muted flex items-center justify-center">
                <span className="material-symbols-outlined text-info text-base">info</span>
              </div>
              <div>
                <p className="text-xs font-bold text-foreground">Info</p>
                <p className="text-[10px] text-faint">text-info · bg-accent-blue-muted</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-lg border border-border bg-sunken p-3">
              <div className="size-8 rounded-md bg-accent-green-muted flex items-center justify-center">
                <span className="material-symbols-outlined text-success text-base">
                  check_circle
                </span>
              </div>
              <div>
                <p className="text-xs font-bold text-foreground">Success</p>
                <p className="text-[10px] text-faint">text-success · bg-accent-green-muted</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-lg border border-border bg-sunken p-3">
              <div className="size-8 rounded-md bg-warning-muted flex items-center justify-center">
                <span className="material-symbols-outlined text-warning text-base">warning</span>
              </div>
              <div>
                <p className="text-xs font-bold text-foreground">Warning</p>
                <p className="text-[10px] text-faint">text-warning · bg-warning-muted</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-lg border border-border bg-sunken p-3">
              <div className="size-8 rounded-md bg-error-muted flex items-center justify-center">
                <span className="material-symbols-outlined text-error text-base">error</span>
              </div>
              <div>
                <p className="text-xs font-bold text-foreground">Error</p>
                <p className="text-[10px] text-faint">text-error · bg-error-muted</p>
              </div>
            </div>
          </div>
        </Card>

        {/* ════════════════════════════════════════════════════
            3. TYPOGRAPHY
        ════════════════════════════════════════════════════ */}
        <Card>
          <SectionHeader
            icon="text_fields"
            title="Typography Scale"
            description="Plus Jakarta Sans across all weights. Use font-display for headings, font-sans for body."
          />

          <div className="flex flex-col gap-0">
            {(
              [
                {
                  label: 'Display / H1',
                  size: '32px',
                  weight: '700',
                  leading: '120%',
                  example: 'Intelligent Tutoring',
                  cls: 'text-[32px] font-bold leading-tight',
                },
                {
                  label: 'H2 / Section',
                  size: '20px',
                  weight: '600',
                  leading: '130%',
                  example: 'Adaptive Learning Paths',
                  cls: 'text-[20px] font-semibold leading-snug',
                },
                {
                  label: 'Body Large',
                  size: '16px',
                  weight: '500',
                  leading: '150%',
                  example: 'AI-driven insights that help students grasp complex concepts faster.',
                  cls: 'text-base font-medium leading-relaxed text-muted',
                },
                {
                  label: 'Body Default',
                  size: '14px',
                  weight: '400',
                  leading: '150%',
                  example:
                    'Descriptions, UI labels, and general interface copy throughout the app.',
                  cls: 'text-sm leading-relaxed text-muted',
                },
                {
                  label: 'Caption',
                  size: '12px',
                  weight: '600',
                  leading: '100%',
                  example: 'SYSTEM GENERATED',
                  cls: 'text-xs font-semibold uppercase tracking-wider text-primary',
                },
              ] as const
            ).map((row, i) => (
              <div
                key={i}
                className="flex flex-col md:flex-row md:items-baseline gap-2 md:gap-8 py-5 border-b border-border last:border-0"
              >
                <div className="w-28 shrink-0">
                  <span className="text-[10px] font-mono text-faint">{row.label}</span>
                </div>
                <div className="flex-1">
                  <span className={row.cls}>{row.example}</span>
                  <p className="mt-1 text-[10px] font-mono text-faint">
                    {row.size} / {row.weight} / {row.leading}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Gradient text demo */}
          <div className="mt-6 p-4 rounded-xl bg-sunken border border-border">
            <p className="text-[10px] font-mono text-faint mb-2">gradient-text utility</p>
            <span className="gradient-text text-3xl font-bold">Grasp Knowledge Faster</span>
          </div>
        </Card>

        {/* ════════════════════════════════════════════════════
            4. GLASSMORPHISM & ELEVATION
        ════════════════════════════════════════════════════ */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Glass showcase */}
          <div className="relative rounded-2xl border border-border overflow-hidden min-h-105">
            {/* Gradient background */}
            <div
              className="absolute inset-0"
              style={{
                background: `
                  radial-gradient(circle at 20% 30%, rgba(100, 103, 242, 0.18) 0%, transparent 50%),
                  radial-gradient(circle at 80% 70%, rgba(56, 189, 248, 0.14) 0%, transparent 50%),
                  radial-gradient(circle at 50% 90%, rgba(255, 135, 135, 0.10) 0%, transparent 40%),
                  #f5f4ff
                `,
              }}
            />

            <div className="relative z-10 p-8">
              <SectionHeader
                icon="blur_on"
                title="Glassmorphism"
                description="Layered blur, opacity, and border treatments."
              />

              {/* Glass panel demo */}
              <div className="flex flex-wrap items-start gap-4 mt-4">
                <div className="w-44 h-44 glass-panel rounded-2xl p-4 flex flex-col justify-between shadow-glass hover:-translate-y-1 transition-transform duration-300">
                  <div className="size-8 rounded-lg bg-primary-muted flex items-center justify-center">
                    <span className="material-symbols-outlined text-primary text-base">layers</span>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-foreground">glass-panel</p>
                    <p className="text-[10px] text-muted mt-0.5">blur(16px) · 65% opacity</p>
                  </div>
                </div>

                <div className="w-44 h-44 glass-panel-heavy rounded-2xl p-4 flex flex-col justify-between shadow-glass -ml-6 mt-8 hover:-translate-y-1 transition-transform duration-300">
                  <div className="size-8 rounded-lg bg-accent-blue-muted flex items-center justify-center">
                    <span className="material-symbols-outlined text-accent-blue text-base">
                      widgets
                    </span>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-foreground">glass-panel-heavy</p>
                    <p className="text-[10px] text-muted mt-0.5">blur(24px) · 80% opacity</p>
                  </div>
                </div>

                <div className="w-28 glass-badge rounded-full px-3 py-1.5 mt-20 flex items-center gap-1.5 shadow-glass">
                  <div className="size-1.5 rounded-full bg-accent-green" />
                  <span className="text-[10px] text-foreground font-medium">glass-badge</span>
                </div>
              </div>
            </div>

            {/* Bottom bar */}
            <div className="absolute bottom-0 left-0 right-0 flex justify-between px-8 py-3 border-t border-black/8 bg-white/60 backdrop-blur-sm z-10">
              <span className="text-[10px] font-mono text-muted">
                --g-glass: rgba(255,255,255,0.70)
              </span>
              <span className="text-[10px] font-mono text-muted">backdrop-filter: blur(16px)</span>
            </div>
          </div>

          {/* Elevation showcase */}
          <Card>
            <SectionHeader
              icon="stacks"
              title="Elevation & Shadows"
              description="Surface layering creates depth without harsh drop shadows."
            />

            <div className="flex flex-col gap-6">
              {/* Layer stack */}
              <div className="flex flex-col gap-3">
                {(
                  [
                    {
                      bg: 'bg-sunken',
                      label: 'Sunken',
                      desc: 'Inset areas, wells, code blocks',
                      shadow: '',
                    },
                    {
                      bg: 'bg-background',
                      label: 'Background',
                      desc: 'Page-level base layer',
                      shadow: '',
                    },
                    {
                      bg: 'bg-surface',
                      label: 'Surface',
                      desc: 'Cards, containers, panels',
                      shadow: 'shadow-soft',
                    },
                    {
                      bg: 'bg-raised',
                      label: 'Raised',
                      desc: 'Dropdowns, popovers, tooltips',
                      shadow: 'shadow-float',
                    },
                  ] as const
                ).map((layer, i) => (
                  <div
                    key={i}
                    className={`${layer.bg} ${layer.shadow} rounded-xl border border-border p-4 flex items-center justify-between`}
                    style={{ marginLeft: `${i * 12}px` }}
                  >
                    <div>
                      <p className="text-xs font-bold text-foreground">{layer.label}</p>
                      <p className="text-[10px] text-muted">{layer.desc}</p>
                    </div>
                    <span className="text-[10px] font-mono text-faint">{layer.bg}</span>
                  </div>
                ))}
              </div>

              {/* Shadow tokens */}
              <div className="space-y-2 mt-2">
                <p className="text-[10px] font-mono text-faint uppercase tracking-wider">
                  Shadow Tokens
                </p>
                {(
                  [
                    { name: 'shadow-soft', desc: 'Default card shadow' },
                    { name: 'shadow-glow', desc: 'Primary glow — CTAs, active items' },
                    { name: 'shadow-float', desc: 'Elevated elements — modals, popovers' },
                    { name: 'shadow-glass', desc: 'Glassmorphic elements' },
                    { name: 'shadow-inset', desc: 'Inner shadow — pressed / sunken states' },
                  ] as const
                ).map((s, i) => (
                  <div
                    key={i}
                    className={`rounded-lg bg-surface border border-border p-3 ${s.name} flex justify-between items-center`}
                  >
                    <span className="text-xs text-foreground">{s.desc}</span>
                    <code className="text-[10px] font-mono text-accent-blue">{s.name}</code>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>

        {/* ════════════════════════════════════════════════════
            5. BORDER RADIUS
        ════════════════════════════════════════════════════ */}
        <Card>
          <SectionHeader
            icon="rounded_corner"
            title="Border Radius Scale"
            description="Consistent rounding tokens from tight to pill."
          />

          <div className="flex flex-wrap items-end gap-6">
            {(
              [
                { token: 'rounded-xs', val: '6px', size: 'size-12' },
                { token: 'rounded-sm', val: '8px', size: 'size-14' },
                { token: 'rounded-md', val: '12px', size: 'size-16' },
                { token: 'rounded-lg', val: '16px', size: 'size-18' },
                { token: 'rounded-xl', val: '24px', size: 'size-20' },
                { token: 'rounded-2xl', val: '32px', size: 'size-24' },
                { token: 'rounded-pill', val: '9999px', size: 'h-10 w-24' },
              ] as const
            ).map((r, i) => (
              <div key={i} className="flex flex-col items-center gap-2">
                <div
                  className={`${r.size} bg-primary/20 border-2 border-primary ${r.token} flex items-center justify-center`}
                >
                  <span className="text-[10px] font-mono text-primary">{r.val}</span>
                </div>
                <code className="text-[10px] font-mono text-muted">{r.token}</code>
              </div>
            ))}
          </div>
        </Card>

        {/* ════════════════════════════════════════════════════
            6. GRADIENTS
        ════════════════════════════════════════════════════ */}
        <Card>
          <SectionHeader
            icon="gradient"
            title="Gradient Utilities"
            description="Ready-to-use CSS classes for brand gradients."
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <div className="rounded-xl overflow-hidden">
              <div className="h-20 gradient-primary" />
              <div className="bg-sunken border border-border border-t-0 p-3 rounded-b-xl">
                <code className="text-[10px] font-mono text-accent-blue">.gradient-primary</code>
                <p className="text-[10px] text-muted mt-0.5">Indigo → Sky · Branding, hero</p>
              </div>
            </div>
            <div className="rounded-xl overflow-hidden">
              <div className="h-20 gradient-button" />
              <div className="bg-sunken border border-border border-t-0 p-3 rounded-b-xl">
                <code className="text-[10px] font-mono text-accent-blue">.gradient-button</code>
                <p className="text-[10px] text-muted mt-0.5">Indigo → Purple · CTAs</p>
              </div>
            </div>
            <div className="rounded-xl overflow-hidden">
              <div className="h-20 gradient-surface border border-border" />
              <div className="bg-sunken border border-border border-t-0 p-3 rounded-b-xl">
                <code className="text-[10px] font-mono text-accent-blue">.gradient-surface</code>
                <p className="text-[10px] text-muted mt-0.5">White 5% → 2% · Card shine</p>
              </div>
            </div>
            <div className="rounded-xl overflow-hidden">
              <div className="h-20 flex items-center justify-center bg-sunken border border-border">
                <span className="gradient-text text-2xl font-bold">.gradient-text</span>
              </div>
              <div className="bg-sunken border border-border border-t-0 p-3 rounded-b-xl">
                <code className="text-[10px] font-mono text-accent-blue">.gradient-text</code>
                <p className="text-[10px] text-muted mt-0.5">Indigo → Sky · Headlines</p>
              </div>
            </div>
          </div>
        </Card>

        {/* ════════════════════════════════════════════════════
            7. INTERACTIVE DEMO (Button / Input / Toggle shapes)
        ════════════════════════════════════════════════════ */}
        <Card>
          <SectionHeader
            icon="touch_app"
            title="Interactive Patterns"
            description="Common interactive element styling. Use these as reference when building components."
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Buttons */}
            <div>
              <p className="text-[10px] font-mono text-faint uppercase tracking-wider mb-4">
                Buttons
              </p>
              <div className="flex flex-col gap-3">
                <button className="h-11 px-5 rounded-xl gradient-button text-white font-semibold text-sm shadow-glow transition-all hover:opacity-90 active:scale-[0.97] flex items-center justify-center gap-2">
                  <span>Primary CTA</span>
                  <span className="material-symbols-outlined text-sm">arrow_forward</span>
                </button>
                <button className="h-11 px-5 rounded-xl bg-surface border border-border text-foreground font-semibold text-sm hover:bg-raised transition-colors flex items-center justify-center gap-2">
                  <span className="material-symbols-outlined text-sm">download</span>
                  <span>Secondary</span>
                </button>
                <button className="h-11 px-5 rounded-xl bg-transparent border border-border text-muted font-medium text-sm hover:text-foreground hover:border-border-hover transition-colors flex items-center justify-center">
                  Ghost / Outline
                </button>
                <button className="h-9 px-4 rounded-full bg-accent-coral-muted text-accent-coral font-semibold text-xs hover:bg-accent-coral hover:text-inverse transition-colors flex items-center justify-center gap-1.5">
                  <span className="material-symbols-outlined text-sm">local_fire_department</span>
                  Destructive
                </button>
              </div>
            </div>

            {/* Inputs */}
            <div>
              <p className="text-[10px] font-mono text-faint uppercase tracking-wider mb-4">
                Inputs
              </p>
              <div className="flex flex-col gap-3">
                <div className="relative">
                  <input
                    className="w-full h-11 bg-sunken border border-border rounded-xl px-4 pl-10 text-sm text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all placeholder:text-faint"
                    placeholder="Default input"
                    readOnly
                  />
                  <span className="material-symbols-outlined absolute left-3 top-2.5 text-faint text-lg">
                    mail
                  </span>
                </div>
                <div className="relative">
                  <input
                    className="w-full h-11 bg-sunken border border-primary rounded-xl px-4 pl-10 text-sm text-foreground focus:outline-none shadow-[0_0_0_3px_rgba(100,103,242,0.15)]"
                    value="Focused state"
                    readOnly
                  />
                  <span className="material-symbols-outlined absolute left-3 top-2.5 text-primary text-lg">
                    search
                  </span>
                </div>
                <div className="relative">
                  <input
                    className="w-full h-11 bg-sunken border border-error rounded-xl px-4 text-sm text-foreground focus:outline-none shadow-[0_0_0_3px_rgba(239,68,68,0.15)]"
                    value="Error state"
                    readOnly
                  />
                  <p className="text-[10px] text-error mt-1 ml-1">This field is required</p>
                </div>
              </div>
            </div>

            {/* Selection controls */}
            <div>
              <p className="text-[10px] font-mono text-faint uppercase tracking-wider mb-4">
                Selection Controls
              </p>
              <div className="flex flex-col gap-5">
                {/* Toggle */}
                <div className="flex items-center gap-4">
                  <div className="w-12 h-7 bg-primary rounded-full relative cursor-pointer shadow-inner">
                    <div className="absolute right-0.5 top-0.5 h-6 w-6 bg-white rounded-full shadow-sm transition-all" />
                  </div>
                  <div className="w-12 h-7 bg-sunken border border-border rounded-full relative cursor-pointer">
                    <div className="absolute left-0.5 top-0.5 h-6 w-6 bg-faint rounded-full transition-all" />
                  </div>
                  <span className="text-[10px] text-muted">Toggle</span>
                </div>

                {/* Checkbox */}
                <div className="flex items-center gap-4">
                  <div className="size-5 rounded-xs bg-primary flex items-center justify-center">
                    <span className="material-symbols-outlined text-white text-sm">check</span>
                  </div>
                  <div className="size-5 rounded-xs border-2 border-border" />
                  <span className="text-[10px] text-muted">Checkbox</span>
                </div>

                {/* Radio */}
                <div className="flex items-center gap-4">
                  <div className="size-5 rounded-full border-2 border-primary flex items-center justify-center">
                    <div className="size-2.5 rounded-full bg-primary" />
                  </div>
                  <div className="size-5 rounded-full border-2 border-border" />
                  <span className="text-[10px] text-muted">Radio</span>
                </div>

                {/* Pills */}
                <div className="flex flex-wrap gap-2 mt-2">
                  <span className="text-[10px] px-3 py-1 rounded-full bg-primary-muted text-primary font-semibold border border-primary/20">
                    Active
                  </span>
                  <span className="text-[10px] px-3 py-1 rounded-full bg-sunken text-muted font-medium border border-border">
                    Inactive
                  </span>
                  <span className="text-[10px] px-3 py-1 rounded-full bg-accent-green-muted text-accent-green font-semibold">
                    Passed
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Focus ring */}
          <div className="mt-8 p-4 rounded-xl bg-sunken border border-border">
            <p className="text-[10px] font-mono text-faint uppercase tracking-wider mb-3">
              Focus Ring
            </p>
            <div className="flex items-center gap-6">
              <button className="h-10 px-4 rounded-xl bg-primary text-white text-sm font-semibold focus-ring">
                Tab to me
              </button>
              <p className="text-xs text-muted">
                Apply <code className="text-accent-blue font-mono text-[10px]">.focus-ring</code> or{' '}
                <code className="text-accent-blue font-mono text-[10px]">focus:ring-primary</code>{' '}
                for keyboard accessibility.
              </p>
            </div>
          </div>
        </Card>

        {/* ════════════════════════════════════════════════════
            8. ICONOGRAPHY
        ════════════════════════════════════════════════════ */}
        <Card>
          <SectionHeader
            icon="token"
            title="Iconography"
            description="Material Symbols Outlined. Use with bg circle treatment for consistency."
          />

          <div className="grid grid-cols-2 gap-6">
            {/* AI Orb */}
            <div className="relative rounded-xl overflow-hidden border border-border min-h-40 flex items-center justify-center">
              <div
                className="absolute inset-0 opacity-70"
                style={{
                  background: `
                    radial-gradient(circle at center, rgba(100,103,242,0.4) 0%, transparent 70%),
                    conic-gradient(from 0deg at 50% 50%, #6467f2 0deg, #38BDF8 120deg, #FF8787 240deg, #6467f2 360deg)
                  `,
                  filter: 'blur(24px)',
                }}
              />
              <div className="relative z-10 glass-panel p-4 rounded-2xl shadow-xl">
                <span className="material-symbols-outlined text-4xl text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]">
                  smart_toy
                </span>
              </div>
              <span className="absolute bottom-2 text-[9px] font-mono text-white/50">
                AI Core — conic gradient mesh
              </span>
            </div>

            {/* Icon grid */}
            <div className="grid grid-cols-4 gap-3">
              {[
                'school',
                'trending_up',
                'group',
                'settings',
                'chat_bubble',
                'notifications',
                'auto_awesome',
                'psychology',
                'analytics',
                'schedule',
                'bookmark',
                'star',
              ].map((icon) => (
                <div
                  key={icon}
                  className="aspect-square rounded-lg bg-sunken border border-border flex items-center justify-center text-muted hover:text-primary hover:border-primary/50 transition-all cursor-pointer group"
                >
                  <span className="material-symbols-outlined group-hover:scale-110 transition-transform">
                    {icon}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <p className="mt-4 text-[10px] text-faint">
            Icon treatment: <code className="text-accent-blue font-mono">text-muted</code> default →{' '}
            <code className="text-accent-blue font-mono">text-primary</code> on hover. Use{' '}
            <code className="text-accent-blue font-mono">bg-primary-muted</code> circle/rounded-lg
            behind icons in nav &amp; cards.
          </p>
        </Card>

        {/* ════════════════════════════════════════════════════
            9. TIMING & ANIMATION
        ════════════════════════════════════════════════════ */}
        <Card>
          <SectionHeader
            icon="animation"
            title="Motion & Timing"
            description="Animation tokens for consistent feel across interactions."
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <p className="text-[10px] font-mono text-faint uppercase tracking-wider mb-3">
                Duration Tokens
              </p>
              <TokenRow
                token="--duration-fast"
                value="150ms"
                desc="Hover states, opacity changes"
              />
              <TokenRow token="--duration-normal" value="250ms" desc="Transitions, transforms" />
              <TokenRow
                token="--duration-slow"
                value="400ms"
                desc="Page transitions, complex animations"
              />
            </div>
            <div>
              <p className="text-[10px] font-mono text-faint uppercase tracking-wider mb-3">
                Easing Curves
              </p>
              <TokenRow
                token="--ease-out"
                value="cubic-bezier(0.16,1,0.3,1)"
                desc="Natural deceleration — most UI motion"
              />
              <TokenRow
                token="--ease-spring"
                value="cubic-bezier(0.34,1.56,0.64,1)"
                desc="Bounce overshoot — buttons, toasts"
              />
            </div>
          </div>

          <div className="mt-6">
            <p className="text-[10px] font-mono text-faint uppercase tracking-wider mb-3">
              Available Keyframes
            </p>
            <div className="flex flex-wrap gap-2">
              {[
                'fade-in',
                'fade-in-up',
                'scale-in',
                'slide-in-right',
                'typing-dot',
                'voice-pulse',
                'shimmer',
                'spin-slow',
                'pulse-ring',
              ].map((name) => (
                <code
                  key={name}
                  className="text-[10px] font-mono text-accent-blue bg-primary-muted px-2 py-1 rounded-md"
                >
                  {name}
                </code>
              ))}
            </div>
          </div>
        </Card>

        {/* ════════════════════════════════════════════════════
            10. Z-INDEX / SPACING
        ════════════════════════════════════════════════════ */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <Card>
            <SectionHeader
              icon="layers"
              title="Z-Index Scale"
              description="Layering order for overlapping elements."
            />
            <TokenRow token="z-dropdown" value="50" desc="Dropdowns, select menus" />
            <TokenRow token="z-sticky" value="100" desc="Sticky headers, nav bars" />
            <TokenRow token="z-overlay" value="200" desc="Overlay backdrop" />
            <TokenRow token="z-modal" value="300" desc="Modal dialogs, drawers" />
            <TokenRow token="z-toast" value="400" desc="Toast notifications (topmost)" />
          </Card>

          <Card>
            <SectionHeader
              icon="space_bar"
              title="Extended Spacing"
              description="Custom spacing tokens beyond Tailwind defaults."
            />
            <TokenRow token="spacing-18" value="4.5rem (72px)" desc="Section padding" />
            <TokenRow token="spacing-88" value="22rem (352px)" desc="Sidebar width" />
            <TokenRow token="spacing-112" value="28rem (448px)" desc="Medium panel width" />
            <TokenRow token="spacing-128" value="32rem (512px)" desc="Large panel / max-w" />
          </Card>
        </div>

        {/* ════════════════════════════════════════════════════
            11. MESH GRADIENT BACKGROUND PREVIEW
        ════════════════════════════════════════════════════ */}
        <div className="relative rounded-2xl border border-border overflow-hidden min-h-80">
          {/* Inline mesh gradient preview */}
          <div className="absolute inset-0 overflow-hidden">
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(135deg, rgba(100,103,242,0.03) 0%, rgba(56,189,248,0.02) 50%, rgba(139,92,246,0.03) 100%)',
              }}
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse at 50% 50%, rgba(100,103,242,0.04) 0%, transparent 70%)',
              }}
            />
            <div
              className="absolute inset-0 opacity-[0.02] mix-blend-multiply pointer-events-none"
              style={{
                backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
                backgroundSize: '128px 128px',
              }}
            />
          </div>

          <div className="relative z-10 p-8 flex flex-col items-center justify-center min-h-80 text-center">
            <p className="text-[10px] font-mono text-muted uppercase tracking-wider mb-4">
              {'<MeshGradientBackground />'}
            </p>
            <h3 className="text-2xl font-bold text-foreground mb-2">
              Lightweight Gradient Background
            </h3>
            <p className="text-sm text-muted max-w-md mb-6">
              Use on auth screens, landing pages, and splash views. Subtle gradient ensures
              excellent text visibility for onboarding forms and content-heavy pages.
            </p>

            {/* Sample glass card on top */}
            <div className="glass-panel rounded-2xl p-6 max-w-sm w-full text-left shadow-glass">
              <div className="flex items-center gap-3 mb-4">
                <div className="size-10 rounded-xl gradient-primary flex items-center justify-center shadow-glow">
                  <span className="material-symbols-outlined text-white text-lg">auto_awesome</span>
                </div>
                <div>
                  <p className="text-sm font-bold text-foreground">Welcome to Graspd</p>
                  <p className="text-[10px] text-muted">Glass card over mesh gradient</p>
                </div>
              </div>
              <div className="h-9 w-full bg-sunken/50 rounded-lg border border-border" />
            </div>
          </div>
        </div>

        {/* ══ Footer ═══════════════════════════════════════── */}
        <footer className="border-t border-border pt-6 pb-4 flex flex-col md:flex-row justify-between items-center text-xs text-faint gap-3">
          <p>Graspd Design System · Light Mode · Production Ready</p>
          <div className="flex items-center gap-1">
            <span className="text-[10px] font-mono">Tokens defined in</span>
            <code className="text-accent-blue font-mono text-[10px]">src/index.css</code>
            <span className="text-[10px] font-mono">·</span>
            <code className="text-accent-blue font-mono text-[10px]">src/lib/theme.ts</code>
          </div>
        </footer>
      </main>
    </div>
  );
}
