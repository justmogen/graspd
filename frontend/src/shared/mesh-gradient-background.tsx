/**
 * MeshGradientBackground
 *
 * Soft animated mesh-gradient backdrop using CSS keyframe-driven blobs.
 * Zero per-frame JS cost — purely CSS animations.
 *
 * Usage:
 *   <MeshGradientBackground />          — default (indigo/blue/coral/purple)
 *   <MeshGradientBackground muted />    — lower intensity for content-heavy pages
 *
 * Place as the first child of a layout wrapper. It uses fixed positioning
 * with -z-10 so it sits behind all content.
 */

interface MeshGradientBackgroundProps {
  /** Reduce blob opacity for less visual noise */
  muted?: boolean
  className?: string
}

export default function MeshGradientBackground({
  muted = false,
  className = '',
}: MeshGradientBackgroundProps) {
  return (
    <div
      className={`fixed inset-0 -z-10 overflow-hidden ${className}`}
      aria-hidden="true"
    >
      {/* Base background tint */}
      <div className="absolute inset-0 bg-background" />

      {/* Animated gradient blobs */}
      <div
        className="mesh-blob blob-1"
        style={muted ? { opacity: 0.3 } : undefined}
      />
      <div
        className="mesh-blob blob-2"
        style={muted ? { opacity: 0.25 } : undefined}
      />
      <div
        className="mesh-blob blob-3"
        style={muted ? { opacity: 0.15 } : undefined}
      />
      <div
        className="mesh-blob blob-4"
        style={muted ? { opacity: 0.18 } : undefined}
      />

      {/* Subtle noise texture overlay */}
      <div
        className="absolute inset-0 opacity-[0.035] mix-blend-overlay pointer-events-none"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
          backgroundSize: '128px 128px',
        }}
      />
    </div>
  )
}
