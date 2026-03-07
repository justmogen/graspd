export default function MeshGradientBackground() {
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: -10,
        overflow: 'hidden',
        background:
          'linear-gradient(135deg, rgba(100,103,242,0.03) 0%, rgba(56,189,248,0.02) 50%, rgba(139,92,246,0.03) 100%)',
        pointerEvents: 'none',
      }}
    >
      {/* Subtle radial overlay for depth */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse at 50% 50%, rgba(100,103,242,0.04) 0%, transparent 70%)',
          pointerEvents: 'none',
        }}
      />

      {/* Fine noise grain for texture */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0.02,
          mixBlendMode: 'multiply' as const,
          pointerEvents: 'none',
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
          backgroundSize: '128px 128px',
        }}
      />
    </div>
  );
}
