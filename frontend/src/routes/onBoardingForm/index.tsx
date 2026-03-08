import { createFileRoute, type FileRoutesByPath } from '@tanstack/react-router';

import { OnboardingForm } from '@/features/onBoardingForm/components/onBoardingForm';
import MeshGradientBackground from '@/shared/mesh-gradient-background';
import { requireOnboarding } from '@/lib/auth-guard';

export const Route = createFileRoute('/onBoardingForm/' as keyof FileRoutesByPath)({
  // requireOnboarding: session required + no existing profile.
  // Users who already completed onboarding are sent to /sessionConfig.
  beforeLoad: requireOnboarding,
  component: OnboardingLayout,
});

function OnboardingLayout() {
  return (
    <div className="relative min-h-screen overflow-x-hidden">
      <MeshGradientBackground />
      <OnboardingForm />
    </div>
  );
}
