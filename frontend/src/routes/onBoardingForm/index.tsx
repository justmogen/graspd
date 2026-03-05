import { createFileRoute, type FileRoutesByPath } from '@tanstack/react-router';
import { OnboardingForm } from '../../features/onBoardingForm/components/onBoardingForm';

// Route is registered as '/onBoardingForm/' in the generated routeTree (trailing slash)
export const Route = createFileRoute('/onBoardingForm/' as keyof FileRoutesByPath)({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center p-4 md:p-8">
      <OnboardingForm />
    </div>
  );
}