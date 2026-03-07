import { createFileRoute, type FileRoutesByPath } from '@tanstack/react-router';

import { OnboardingForm } from '@/features/onBoardingForm/components/onBoardingForm';
import MeshGradientBackground from '@/shared/mesh-gradient-background';

export const Route = createFileRoute('/onBoardingForm/' as keyof FileRoutesByPath)({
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
