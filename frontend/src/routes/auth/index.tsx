import { createFileRoute, Outlet } from '@tanstack/react-router'

import MeshGradientBackground from '@/shared/mesh-gradient-background'

export const Route = createFileRoute('/auth/')({
  component: AuthLayout,
})

/**
 * Auth layout — full-screen, mesh-gradient backdrop.
 * Wraps all /auth/* child routes (login, register, forgot-password, etc.)
 * with the animated background so each page doesn't re-mount it.
 */
function AuthLayout() {
  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden">
      <MeshGradientBackground />
      <Outlet />
    </div>
  )
}
