import { createFileRoute } from '@tanstack/react-router'

import DesignSystemShowcase from '@/shared/design-system-showcase'

export const Route = createFileRoute('/dashboard/')({
  component: Dashboard,
})

/**
 * Dashboard — landing page for authenticated users.
 * Temporarily renders the DesignSystemShowcase so the design reference
 * is accessible at this route during development.
 * Replace with the real dashboard layout when building it.
 */
function Dashboard() {
  return <DesignSystemShowcase />
}
