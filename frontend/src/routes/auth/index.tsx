import { createFileRoute } from '@tanstack/react-router'

import AuthPage from '@/features/auth'
import MeshGradientBackground from '@/shared/mesh-gradient-background'

export const Route = createFileRoute('/auth/')({
  component: AuthLayout,
})
function AuthLayout() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden">
      <MeshGradientBackground />
      <AuthPage />
    </div>
  )
}
