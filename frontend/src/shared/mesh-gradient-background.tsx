/**
 * MeshGradientBackground
 *
 * Self-contained aurora-style animated background.
 * All styles are inline or via a single injected <style> for @keyframes.
 * Zero external CSS class dependencies — safe to drop anywhere.
 *
 * Intended for: auth pages, landing page, onboarding splash.
 */

const KF = `
@keyframes ab1{
  0%  { transform: translate(0,0) scale(1); }
  35% { transform: translate(10vw, 8vh) scale(1.18); }
  70% { transform: translate(4vw, 14vh) scale(0.95); }
  100%{ transform: translate(0,0) scale(1); }
}
@keyframes ab2{
  0%  { transform: translate(0,0) scale(1); }
  40% { transform: translate(-12vw,-10vh) scale(1.22); }
  75% { transform: translate(-6vw,-4vh) scale(0.92); }
  100%{ transform: translate(0,0) scale(1); }
}
@keyframes ab3{
  0%  { transform: translate(0,0) scale(1); }
  45% { transform: translate(9vw,-12vh) scale(0.85); }
  80% { transform: translate(3vw,-6vh) scale(1.1); }
  100%{ transform: translate(0,0) scale(1); }
}
@keyframes ab4{
  0%  { transform: translate(0,0) scale(1); }
  50% { transform: translate(-7vw, 13vh) scale(1.15); }
  80% { transform: translate(-2vw, 5vh) scale(0.9); }
  100%{ transform: translate(0,0) scale(1); }
}
@keyframes ab5{
  0%  { transform: translate(0,0) scale(1) rotate(0deg); }
  45% { transform: translate(6vw,-8vh) scale(1.14) rotate(15deg); }
  100%{ transform: translate(0,0) scale(1) rotate(0deg); }
}
`

const blob = (
  w: string,
  h: string,
  pos: React.CSSProperties,
  gradient: string,
  opacity: number,
  blur: number,
  anim: string,
): React.CSSProperties => ({
  position: 'absolute',
  width: w,
  height: h,
  borderRadius: '50%',
  background: gradient,
  filter: `blur(${blur}px)`,
  opacity,
  animation: anim,
  willChange: 'transform',
  pointerEvents: 'none',
  ...pos,
})

export default function MeshGradientBackground() {
  return (
    <>
      {/* Keyframes only — no class names, no bleed into global styles */}
      <style dangerouslySetInnerHTML={{ __html: KF }} />

      <div
        aria-hidden="true"
        style={{ position: 'fixed', inset: 0, zIndex: -10, overflow: 'hidden', background: 'var(--g-bg)' }}
      >
        {/* 1 — Indigo, upper-left, dominant */}
        <div style={blob(
          '100vw', '70vh',
          { top: '-22%', left: '-18%' },
          'radial-gradient(ellipse at 38% 48%, #6467f2 0%, rgba(100,103,242,0.55) 38%, rgba(100,103,242,0.08) 65%, transparent 80%)',
          0.82, 55, 'ab1 19s ease-in-out infinite',
        )} />

        {/* 2 — Sky blue, lower-right */}
        <div style={blob(
          '90vw', '72vh',
          { bottom: '-18%', right: '-20%' },
          'radial-gradient(ellipse at 58% 52%, #38BDF8 0%, rgba(56,189,248,0.52) 36%, rgba(56,189,248,0.07) 62%, transparent 80%)',
          0.75, 60, 'ab2 24s ease-in-out infinite',
        )} />

        {/* 3 — Violet, center-left mid-band */}
        <div style={blob(
          '68vw', '62vh',
          { top: '18%', left: '-10%' },
          'radial-gradient(ellipse at center, #8B5CF6 0%, rgba(139,92,246,0.48) 35%, rgba(139,92,246,0.06) 60%, transparent 78%)',
          0.62, 48, 'ab3 22s ease-in-out infinite',
        )} />

        {/* 4 — Coral, right-center accent */}
        <div style={blob(
          '55vw', '50vh',
          { top: '28%', right: '-4%' },
          'radial-gradient(ellipse at center, #FF8787 0%, rgba(255,135,135,0.46) 34%, rgba(255,135,135,0.06) 60%, transparent 78%)',
          0.55, 52, 'ab4 28s ease-in-out infinite',
        )} />

        {/* 5 — Indigo→sky overlap halo, center */}
        <div style={blob(
          '80vw', '75vh',
          { top: '5%', left: '15%' },
          'radial-gradient(ellipse at center, rgba(100,103,242,0.55) 0%, rgba(56,189,248,0.38) 40%, rgba(139,92,246,0.12) 62%, transparent 78%)',
          0.48, 80, 'ab5 17s ease-in-out infinite',
        )} />

        {/* Noise grain */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            opacity: 0.045,
            mixBlendMode: 'multiply' as const,
            pointerEvents: 'none',
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
            backgroundSize: '128px 128px',
          }}
        />
      </div>
    </>
  )
}
