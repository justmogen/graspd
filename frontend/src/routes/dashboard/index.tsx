import { createFileRoute } from '@tanstack/react-router';

import { TopBar } from '@/components/ui/top-bar';
import { ProfileAvatar } from '@/features/profile';
import DesignSystemShowcase from '@/shared/design-system-showcase';

import { requireProfile } from '@/lib/auth-guard';

export const Route = createFileRoute('/dashboard/')({
  beforeLoad: requireProfile,
  component: Dashboard,
});

/**
 * Dashboard — landing page for authenticated users.
 * Temporarily renders the DesignSystemShowcase so the design reference
 * is accessible at this route during development.
 * Replace with the real dashboard layout when building it.
 */
function Dashboard() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <TopBar
        center={<span className="text-sm font-medium text-muted">Dashboard</span>}
        right={<ProfileAvatar />}
      />
      <DesignSystemShowcase />
    </div>
  );
}
